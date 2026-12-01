"use server";

import { redirect } from "next/navigation";
import { localInputToDate } from "@/lib/datetime";
import { field, type FormState } from "@/lib/forms";
import { getLocale, getTranslations } from "next-intl/server";
import { dispatchAlert } from "@/lib/alerts";
import { alertFor, classify, formatGlucose, isMealContext, isPlausible, parseGlucoseInput } from "@/lib/glucose";
import { getTargets } from "@/lib/readings";
import { getProfile, requirePatient } from "@/lib/session";
import { DEFAULT_TIME_ZONE } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";

/** Tolerância para relógios um pouco adiantados. */
const FUTURE_TOLERANCE_MS = 5 * 60_000;

/** Registra uma medição nova ou, com o campo "id", corrige uma existente. */
export async function saveReading(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const patient = await requirePatient();
  const profile = await getProfile();
  const unit = profile?.unidade_preferida ?? "mg/dL";
  const timeZone = profile?.fuso_horario ?? DEFAULT_TIME_ZONE;

  const id = field(formData, "id");
  const valor = field(formData, "valor");
  const medidoEm = field(formData, "medidoEm");
  const momento = field(formData, "momento");
  const values = { valor, medidoEm, momento };

  const fieldErrors: Record<string, string> = {};
  let error: string | undefined;

  const mgdl = parseGlucoseInput(valor, unit);
  if (valor === "") fieldErrors.valor = "required";
  else if (mgdl === null) fieldErrors.valor = "invalidNumber";
  else if (!isPlausible(mgdl)) {
    // Fora do que o glicosímetro mede ("LO"/"HI"): emergência, não salva.
    fieldErrors.valor = "outOfRange";
    error = "glucoseEmergency";
  }

  const measuredAt = localInputToDate(medidoEm, timeZone);
  if (!measuredAt) fieldErrors.medidoEm = "invalidDate";
  else if (measuredAt.getTime() > Date.now() + FUTURE_TOLERANCE_MS) fieldErrors.medidoEm = "futureDate";

  if (!isMealContext(momento)) fieldErrors.momento = "invalidOption";

  if (error || Object.keys(fieldErrors).length > 0) return { error, fieldErrors, values };

  const supabase = await createClient();
  const row = { valor_mgdl: mgdl!, medido_em: measuredAt!.toISOString(), momento };

  if (id) {
    // A regra do banco só deixa alterar quem pode; 0 linhas = sem permissão.
    const { data, error: dbError } = await supabase
      .from("glucose_readings")
      .update(row)
      .eq("id", id)
      .select("id");
    if (dbError) return { error: "generic", values };
    if (!data?.length) return { error: "notAllowed", values };
    redirect("/historico?alterada=1");
  }

  const { data, error: dbError } = await supabase
    .from("glucose_readings")
    .insert({ ...row, patient_id: patient.id, origem: "manual" })
    .select("id")
    .single<{ id: string }>();
  if (dbError || !data) return { error: "generic", values };

  // Fora dos limites de aviso: avisa quem acompanha o paciente.
  const { alerts, targets } = await getTargets(patient.id);
  const kind = alertFor(mgdl!, alerts);
  if (kind) {
    const t = await getTranslations();
    const locale = await getLocale();
    const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit" }).format(measuredAt!);
    await dispatchAlert({
      readingId: data.id,
      patientId: patient.id,
      kind,
      message: (alertId) => ({
        title: t(`alerts.${kind}Title`, { name: patient.nome_exibicao }),
        body: t("alerts.body", {
          value: formatGlucose(mgdl!, unit, locale),
          unit,
          range: t(`range.${classify(mgdl!, targets)}`),
          time,
          by: profile?.nome ?? "",
        }),
        url: `/alerta/${alertId}`,
        urgent: kind === "hypo",
      }),
    }).catch(() => undefined); // o alerta nunca impede salvar a medição
  }

  redirect(`/?registrada=${data.id}`);
}

export async function deleteReading(formData: FormData) {
  const id = field(formData, "id");
  if (id) {
    const supabase = await createClient();
    const { data } = await supabase.from("glucose_readings").delete().eq("id", id).select("id");
    if (!data?.length) redirect(`/historico/${id}?erro=apagar`);
  }
  redirect("/historico?apagada=1");
}
