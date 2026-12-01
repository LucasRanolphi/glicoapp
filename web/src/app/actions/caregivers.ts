"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { field } from "@/lib/forms";
import { listAccessiblePatients, PATIENT_COOKIE, requirePatient, requireUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f-]{36}$/i;

async function rememberPatient(patientId: string) {
  (await cookies()).set(PATIENT_COOKIE, patientId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });
}

/** Troca o paciente mostrado nas telas (para quem acompanha mais de um). */
export async function selectPatient(formData: FormData) {
  const id = field(formData, "patientId");
  const patients = await listAccessiblePatients();
  if (patients.some((p) => p.id === id)) await rememberPatient(id);
  redirect("/");
}

/** O dono gera um link de convite (vale 7 dias, uma pessoa). */
export async function createInvite() {
  const patient = await requirePatient();
  const supabase = await createClient();
  await supabase.from("caregiver_invites").insert({ patient_id: patient.id });
  revalidatePath("/cuidadores");
  redirect("/cuidadores?convite=novo");
}

export async function cancelInvite(formData: FormData) {
  const id = field(formData, "inviteId");
  if (UUID_RE.test(id)) {
    const supabase = await createClient();
    await supabase.from("caregiver_invites").delete().eq("id", id);
  }
  revalidatePath("/cuidadores");
}

/** O dono remove um cuidador, ou o cuidador deixa de acompanhar. */
export async function removeCaregiver(formData: FormData) {
  const patientId = field(formData, "patientId");
  const caregiverId = field(formData, "caregiverId");
  if (UUID_RE.test(patientId) && UUID_RE.test(caregiverId)) {
    const supabase = await createClient();
    await supabase
      .from("caregiver_links")
      .delete()
      .eq("patient_id", patientId)
      .eq("caregiver_profile_id", caregiverId);
  }
  revalidatePath("/", "layout");
  redirect("/cuidadores?removido=1");
}

/** Preferências de alerta do cuidador para um paciente. */
export async function updateAlertPrefs(formData: FormData) {
  const userId = await requireUserId();
  const patientId = field(formData, "patientId");
  if (!UUID_RE.test(patientId)) return;
  const supabase = await createClient();
  await supabase
    .from("caregiver_links")
    .update({
      alertas_ativos: formData.get("alertasAtivos") === "on",
      alerta_push: formData.get("alertaPush") === "on",
      alerta_email: formData.get("alertaEmail") === "on",
    })
    .eq("patient_id", patientId)
    .eq("caregiver_profile_id", userId);
  revalidatePath("/cuidadores");
  redirect("/cuidadores?salvo=1");
}

/** Quem recebeu o link aceita o convite e passa a acompanhar o paciente. */
export async function acceptInvite(formData: FormData) {
  await requireUserId();
  const token = field(formData, "token");
  if (!UUID_RE.test(token)) redirect("/convite/invalido");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error || typeof data !== "string") {
    redirect(`/convite/${token}?erro=${error?.code === "22023" ? "dono" : "invalido"}`);
  }
  await rememberPatient(data);
  revalidatePath("/", "layout");
  redirect("/?convite=aceito");
}
