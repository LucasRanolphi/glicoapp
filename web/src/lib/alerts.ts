import { sendNotification, setVapidDetails } from "web-push";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

/**
 * Envio dos alertas para quem acompanha o paciente.
 * - Notificação no navegador (Web Push): funciona já, com as chaves VAPID.
 * - E-mail (Resend) e repetição após 15 minutos: só com as chaves secretas
 *   configuradas no servidor (etapa 8, publicação). Ver web/README.md.
 */

export interface AlertMessage {
  title: string;
  body: string;
  /** Página aberta ao tocar na notificação. */
  url: string;
  /** Hipoglicemia: a notificação fica na tela até a pessoa tocar. */
  urgent: boolean;
}

interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

let vapidReady: boolean | null = null;
function ensureVapid(): boolean {
  if (vapidReady !== null) return vapidReady;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  vapidReady = Boolean(publicKey && privateKey);
  if (vapidReady) {
    setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:alertas@glicoapp.example", publicKey!, privateKey!);
  }
  return vapidReady;
}

/** Envia a mesma mensagem para vários aparelhos. Devolve quantos receberam. */
export async function sendPush(targets: PushTarget[], message: AlertMessage, tag: string): Promise<number> {
  if (!ensureVapid() || targets.length === 0) return 0;
  const payload = JSON.stringify({ ...message, tag });
  const results = await Promise.allSettled(
    targets.map((s) =>
      sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
        TTL: 60 * 60,
        urgency: message.urgent ? "high" : "normal",
        timeout: 8000,
      }),
    ),
  );
  return results.filter((r) => r.status === "fulfilled").length;
}

/**
 * Cria o alerta de uma medição e avisa os outros que acompanham o paciente.
 * Roda com a sessão de quem registrou (as regras do banco limitam o acesso).
 */
export async function dispatchAlert(params: {
  readingId: string;
  patientId: string;
  kind: "hypo" | "hyper";
  message: (alertId: string) => AlertMessage;
}): Promise<void> {
  const supabase = await createClient();
  const { data: alert } = await supabase
    .from("alert_events")
    .insert({ reading_id: params.readingId, patient_id: params.patientId, tipo: params.kind })
    .select("id")
    .single<{ id: string }>();
  if (!alert) return;

  const message = params.message(alert.id);
  const { data: targets } = await supabase.rpc("alert_push_targets", { p_alert_id: alert.id });
  await sendPush((targets as PushTarget[] | null) ?? [], message, `alerta-${alert.id}`);
  const recorder = (await supabase.auth.getClaims()).data?.claims?.sub;
  await sendAlertEmails(params.patientId, message, recorder).catch(() => undefined);
}

/* ---------- E-mail (opcional) ---------- */

/** Destinatários de e-mail: cuidadores ativos que escolheram receber por e-mail (menos quem registrou). */
async function sendAlertEmails(patientId: string, message: AlertMessage, recorderId?: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ALERT_EMAIL_FROM;
  const admin = createAdminClient();
  if (!apiKey || !from || !admin) return;

  const { data: links } = await admin
    .from("caregiver_links")
    .select("caregiver_profile_id")
    .eq("patient_id", patientId)
    .eq("status", "ativo")
    .eq("alertas_ativos", true)
    .eq("alerta_email", true);
  const emails: string[] = [];
  for (const l of (links ?? []).filter((x) => x.caregiver_profile_id !== recorderId)) {
    const { data } = await admin.auth.admin.getUserById(l.caregiver_profile_id);
    if (data.user?.email) emails.push(data.user.email);
  }
  if (!emails.length) return;

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: emails,
      subject: message.title,
      text: `${message.body}\n\n${new URL(message.url, site).href}`,
    }),
  });
}
