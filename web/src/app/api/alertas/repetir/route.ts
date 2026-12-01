import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { sendPush } from "@/lib/alerts";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Repetição do alerta de hipoglicemia (PROJETO.md, seção 9): se ninguém abriu
 * o alerta em 15 minutos, reenvia UMA vez.
 *
 * Precisa ser chamado a cada poucos minutos por um agendador (ex.: Vercel
 * Cron, na publicação), com o cabeçalho "Authorization: Bearer <CRON_SECRET>".
 * Só funciona com SUPABASE_SERVICE_ROLE_KEY e CRON_SECRET configurados.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY ausente" }, { status: 503 });

  const now = Date.now();
  const { data: due } = await admin
    .from("alert_events")
    .select("id, patient_id, criado_por, reading_id, patients(nome_exibicao), glucose_readings(valor_mgdl)")
    .eq("tipo", "hypo")
    .is("aberto_em", null)
    .is("reenviado_em", null)
    .lte("criado_em", new Date(now - 15 * 60_000).toISOString())
    .gte("criado_em", new Date(now - 3 * 3600_000).toISOString());

  const t = await getTranslations({ locale: "pt-BR", namespace: "alerts" });
  let resent = 0;
  for (const alert of due ?? []) {
    // Marca antes de enviar: se duas execuções se cruzarem, só uma reenvia.
    const { data: claimed } = await admin
      .from("alert_events")
      .update({ reenviado_em: new Date().toISOString() })
      .eq("id", alert.id)
      .is("reenviado_em", null)
      .select("id");
    if (!claimed?.length) continue;

    const { data: owner } = await admin.from("patients").select("profile_id_dono").eq("id", alert.patient_id).single();
    const { data: links } = await admin
      .from("caregiver_links")
      .select("caregiver_profile_id")
      .eq("patient_id", alert.patient_id)
      .eq("status", "ativo")
      .eq("alertas_ativos", true)
      .eq("alerta_push", true);
    const people = [owner?.profile_id_dono, ...(links ?? []).map((l) => l.caregiver_profile_id)].filter(
      (id): id is string => !!id && id !== alert.criado_por,
    );
    if (!people.length) continue;
    const { data: subs } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth").in("profile_id", people);

    const patient = alert.patients as unknown as { nome_exibicao: string } | null;
    const reading = alert.glucose_readings as unknown as { valor_mgdl: number } | null;
    resent += await sendPush(
      subs ?? [],
      {
        title: t("repeatTitle", { name: patient?.nome_exibicao ?? "" }),
        body: t("repeatBody", { value: reading?.valor_mgdl ?? "" }),
        url: `/alerta/${alert.id}`,
        urgent: true,
      },
      `alerta-${alert.id}`,
    );
  }
  return NextResponse.json({ checked: due?.length ?? 0, resent });
}
