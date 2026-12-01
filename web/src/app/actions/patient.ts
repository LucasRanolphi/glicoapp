"use server";

import { redirect } from "next/navigation";
import { birthDateError, field, isDiabetesType, nameError, type FormState } from "@/lib/forms";
import { requireUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function createPatient(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const userId = await requireUserId();
  const forSelf = field(formData, "paraQuem") !== "outro";
  const nome = field(formData, "nome");
  const nascimento = field(formData, "nascimento");
  const tipo = field(formData, "tipoDiabetes");
  const values = { paraQuem: forSelf ? "eu" : "outro", nome, nascimento, tipoDiabetes: tipo };

  const fieldErrors: Record<string, string> = {};
  const nomeError = nameError(nome);
  if (nomeError) fieldErrors.nome = nomeError;
  const dateError = birthDateError(nascimento);
  if (dateError) fieldErrors.nascimento = dateError;
  if (tipo !== "" && !isDiabetesType(tipo)) fieldErrors.tipoDiabetes = "invalidOption";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("patients").insert({
    profile_id_dono: userId,
    para_si_mesmo: forSelf,
    nome_exibicao: nome,
    data_nascimento: nascimento || null,
    tipo_diabetes: tipo || null,
  });
  if (error) {
    // 23505 = violação de unicidade: a conta já tem um perfil "eu mesmo".
    return { error: error.code === "23505" ? "selfPatientExists" : "generic", values };
  }

  redirect("/");
}
