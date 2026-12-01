import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { PATIENT_COOKIE } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

/**
 * Aberto ao tocar na notificação: marca o alerta como visto (assim ele não é
 * repetido) e mostra a medição.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/alerta/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/");

  const supabase = await createClient();
  const { data: readingId } = await supabase.rpc("open_alert", { p_alert_id: id });
  if (typeof readingId !== "string") redirect("/");

  const { data: alert } = await supabase
    .from("alert_events")
    .select("patient_id")
    .eq("id", id)
    .maybeSingle<{ patient_id: string }>();
  if (alert) {
    (await cookies()).set(PATIENT_COOKIE, alert.patient_id, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      httpOnly: true,
    });
  }
  redirect(`/historico/${readingId}`);
}
