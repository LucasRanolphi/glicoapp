import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";

export interface Profile {
  id: string;
  nome: string;
  idioma: string;
  unidade_preferida: "mg/dL" | "mmol/L";
  fuso_horario: string;
}

export interface Patient {
  id: string;
  profile_id_dono: string;
  para_si_mesmo: boolean;
  nome_exibicao: string;
  data_nascimento: string | null;
  tipo_diabetes: string | null;
}

/** Id do usuário logado, ou null. O token é verificado (getClaims), não só lido. */
export const getUserId = cache(async (): Promise<string | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

export async function requireUserId(): Promise<string> {
  const id = await getUserId();
  if (!id) redirect("/entrar");
  return id;
}

export const getProfile = cache(async (): Promise<Profile | null> => {
  const id = await getUserId();
  if (!id) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, nome, idioma, unidade_preferida, fuso_horario")
    .eq("id", id)
    .maybeSingle<Profile>();
  return data;
});

/** Cookie com o paciente escolhido na tela (para quem acompanha mais de um). */
export const PATIENT_COOKIE = "glicoapp_paciente";

/** Todos os pacientes que o usuário criou ou acompanha como cuidador. */
export const listAccessiblePatients = cache(async (): Promise<Patient[]> => {
  await requireUserId();
  const supabase = await createClient();
  const { data } = await supabase
    .from("patients")
    .select("id, profile_id_dono, para_si_mesmo, nome_exibicao, data_nascimento, tipo_diabetes")
    .order("criado_em")
    .overrideTypes<Patient[], { merge: false }>();
  return data ?? [];
});

/**
 * Paciente acompanhado na tela: o escolhido (cookie), se o usuário ainda
 * tiver acesso; senão o próprio usuário, se for paciente; senão o primeiro
 * que ele criou ou acompanha.
 */
export const getCurrentPatient = cache(async (): Promise<Patient | null> => {
  const userId = await requireUserId();
  const patients = await listAccessiblePatients();
  if (!patients.length) return null;
  const chosen = (await cookies()).get(PATIENT_COOKIE)?.value;
  const owned = patients.filter((p) => p.profile_id_dono === userId);
  return (
    patients.find((p) => p.id === chosen) ??
    owned.find((p) => p.para_si_mesmo) ??
    owned[0] ??
    patients[0]
  );
});

/** Garante que há um paciente; no primeiro acesso, leva ao cadastro do perfil. */
export async function requirePatient(): Promise<Patient> {
  const patient = await getCurrentPatient();
  if (!patient) redirect("/perfil-paciente");
  return patient;
}
