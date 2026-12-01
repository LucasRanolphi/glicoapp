"use server";

import { revalidatePath } from "next/cache";
import { birthDateError, field, isDiabetesType, nameError, type FormState } from "@/lib/forms";
import {
  areTargetsValid,
  DEFAULT_ALERT_THRESHOLDS,
  DEFAULT_TARGETS,
  isPlausible,
  parseGlucoseInput,
  type GlucoseUnit,
} from "@/lib/glucose";
import { getProfile, getUserId, requirePatient, requireUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function saveUnit(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const unit = field(formData, "unidade");
  if (unit !== "mg/dL" && unit !== "mmol/L") return { fieldErrors: { unidade: "invalidOption" } };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ unidade_preferida: unit }).eq("id", userId);
  if (error) return { error: "generic" };
  revalidatePath("/", "layout");
  return { done: true };
}

const TARGET_FIELDS = ["muitoBaixo", "baixo", "alto", "muitoAlto", "alertaAbaixo", "alertaAcima"] as const;

export async function saveTargets(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const patient = await requirePatient();
  const userId = await getUserId();
  if (patient.profile_id_dono !== userId) return { error: "notAllowed" };
  const unit: GlucoseUnit = (await getProfile())?.unidade_preferida ?? "mg/dL";

  const values: Record<string, string> = {};
  const mgdl: Record<string, number> = {};
  const fieldErrors: Record<string, string> = {};
  for (const name of TARGET_FIELDS) {
    values[name] = field(formData, name);
    const v = parseGlucoseInput(values[name], unit);
    if (values[name] === "") fieldErrors[name] = "required";
    else if (v === null) fieldErrors[name] = "invalidNumber";
    else if (!isPlausible(v)) fieldErrors[name] = "outOfRange";
    else mgdl[name] = v;
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const targets = {
    veryLowBelow: mgdl.muitoBaixo,
    lowBelow: mgdl.baixo,
    highAbove: mgdl.alto,
    veryHighAbove: mgdl.muitoAlto,
  };
  if (!areTargetsValid(targets)) return { error: "targetsOrder", values };
  if (mgdl.alertaAbaixo >= mgdl.alertaAcima) return { error: "alertsOrder", values };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("targets")
    .update({
      muito_baixo_abaixo_de: targets.veryLowBelow,
      baixo_abaixo_de: targets.lowBelow,
      alto_acima_de: targets.highAbove,
      muito_alto_acima_de: targets.veryHighAbove,
      alerta_abaixo_de: mgdl.alertaAbaixo,
      alerta_acima_de: mgdl.alertaAcima,
    })
    .eq("patient_id", patient.id)
    .select("patient_id");
  if (error) return { error: "generic", values };
  if (!data?.length) return { error: "notAllowed", values };

  revalidatePath("/", "layout");
  return { done: true, values };
}

export async function resetTargets(): Promise<void> {
  const patient = await requirePatient();
  const supabase = await createClient();
  await supabase
    .from("targets")
    .update({
      muito_baixo_abaixo_de: DEFAULT_TARGETS.veryLowBelow,
      baixo_abaixo_de: DEFAULT_TARGETS.lowBelow,
      alto_acima_de: DEFAULT_TARGETS.highAbove,
      muito_alto_acima_de: DEFAULT_TARGETS.veryHighAbove,
      alerta_abaixo_de: DEFAULT_ALERT_THRESHOLDS.below,
      alerta_acima_de: DEFAULT_ALERT_THRESHOLDS.above,
    })
    .eq("patient_id", patient.id);
  revalidatePath("/", "layout");
}

export async function updatePatient(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const patient = await requirePatient();
  const userId = await getUserId();
  if (patient.profile_id_dono !== userId) return { error: "notAllowed" };

  const nome = field(formData, "nome");
  const nascimento = field(formData, "nascimento");
  const tipo = field(formData, "tipoDiabetes");
  const values = { nome, nascimento, tipoDiabetes: tipo };

  const fieldErrors: Record<string, string> = {};
  const nomeError = nameError(nome);
  if (nomeError) fieldErrors.nome = nomeError;
  const dateError = birthDateError(nascimento);
  if (dateError) fieldErrors.nascimento = dateError;
  if (tipo !== "" && !isDiabetesType(tipo)) fieldErrors.tipoDiabetes = "invalidOption";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase
    .from("patients")
    .update({ nome_exibicao: nome, data_nascimento: nascimento || null, tipo_diabetes: tipo || null })
    .eq("id", patient.id);
  if (error) return { error: "generic", values };

  revalidatePath("/", "layout");
  return { done: true, values };
}
