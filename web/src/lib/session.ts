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

/**
 * Paciente acompanhado na tela. Por enquanto: o próprio usuário, se ele for
 * paciente; senão o primeiro que ele criou ou acompanha. A troca entre
 * pacientes chega com os cuidadores (etapa 5).
 */
export const getCurrentPatient = cache(async (): Promise<Patient | null> => {
  const userId = await requireUserId();
  const supabase = await createClient();
  const { data } = await supabase
    .from("patients")
    .select("id, profile_id_dono, para_si_mesmo, nome_exibicao, data_nascimento, tipo_diabetes")
    .order("criado_em")
    .overrideTypes<Patient[], { merge: false }>();
  if (!data?.length) return null;
  const owned = data.filter((p) => p.profile_id_dono === userId);
  return owned.find((p) => p.para_si_mesmo) ?? owned[0] ?? data[0];
});

/** Garante que há um paciente; no primeiro acesso, leva ao cadastro do perfil. */
export async function requirePatient(): Promise<Patient> {
  const patient = await getCurrentPatient();
  if (!patient) redirect("/perfil-paciente");
  return patient;
}
