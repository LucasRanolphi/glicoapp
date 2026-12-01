import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DeleteReadingButton } from "@/components/DeleteReadingButton";
import { FormAlert } from "@/components/form";
import { ReadingForm } from "@/components/ReadingForm";
import { DEFAULT_TIME_ZONE } from "@/i18n/config";
import { toLocalInputValue } from "@/lib/datetime";
import { formatGlucose } from "@/lib/glucose";
import { getReading } from "@/lib/readings";
import { getProfile, requirePatient } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("readingForm");
  return { title: t("editTitle") };
}

/** Corrigir ou apagar uma medição. */
export default async function EditReadingPage({ params, searchParams }: PageProps<"/historico/[id]">) {
  await requirePatient();
  const { id } = await params;
  const { erro } = await searchParams;
  const reading = await getReading(id);
  if (!reading) notFound();

  const profile = await getProfile();
  const t = await getTranslations("readingForm");
  const unit = profile?.unidade_preferida ?? "mg/dL";
  const timeZone = profile?.fuso_horario ?? DEFAULT_TIME_ZONE;
  // Valor para o campo: ponto decimal e sem separador de milhar (ex.: "112" ou "6.2").
  const valor = formatGlucose(reading.valueMgdl, unit, "en").replace(",", "");

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("editTitle")}</h1>
      {erro === "apagar" && <FormAlert errorKey="notAllowed" />}
      <ReadingForm
        unit={unit}
        defaultMeasuredAt={toLocalInputValue(reading.measuredAt, timeZone)}
        maxMeasuredAt={toLocalInputValue(new Date(), timeZone)}
        suggestedContext={reading.context}
        initial={{ id: reading.id, valor }}
        cancelHref="/historico"
      />
      <hr className="border-line" />
      <DeleteReadingButton id={reading.id} />
    </div>
  );
}
