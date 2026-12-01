"use server";

import { getTranslations } from "next-intl/server";
import { sendPush } from "@/lib/alerts";
import { requireUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

interface SubscriptionJson {
  endpoint?: unknown;
  keys?: { p256dh?: unknown; auth?: unknown };
}

/** Guarda este aparelho para receber alertas. */
export async function savePushSubscription(json: string, device: string): Promise<{ ok: boolean }> {
  const userId = await requireUserId();
  let sub: SubscriptionJson;
  try {
    sub = JSON.parse(json);
  } catch {
    return { ok: false };
  }
  const endpoint = sub.endpoint;
  const p256dh = sub.keys?.p256dh;
  const auth = sub.keys?.auth;
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || typeof p256dh !== "string" || typeof auth !== "string") {
    return { ok: false };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ profile_id: userId, endpoint, p256dh, auth, dispositivo: device.slice(0, 120) }, { onConflict: "endpoint" });
  return { ok: !error };
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  await requireUserId();
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

/** Manda uma notificação de teste para os aparelhos do próprio usuário. */
export async function sendTestPush(): Promise<{ sent: number }> {
  await requireUserId();
  const t = await getTranslations("alerts");
  const supabase = await createClient();
  const { data } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .overrideTypes<{ endpoint: string; p256dh: string; auth: string }[], { merge: false }>();
  const sent = await sendPush(data ?? [], { title: t("testTitle"), body: t("testBody"), url: "/alertas", urgent: false }, "teste");
  return { sent };
}
