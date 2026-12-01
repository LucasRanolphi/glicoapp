import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ReadingForm } from "@/components/ReadingForm";
import { DEFAULT_TIME_ZONE } from "@/i18n/config";
import { toLocalInputValue, zonedParts } from "@/lib/datetime";
import { suggestMealContext } from "@/lib/glucose";
import { getProfile, requirePatient } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("readingForm");
  return { title: t("title") };
}

export default async function RegisterReadingPage() {
  const patient = await requirePatient();
  const profile = await getProfile();
  const t = await getTranslations("readingForm");
  const timeZone = profile?.fuso_horario ?? DEFAULT_TIME_ZONE;
  const now = new Date();
  const nowLocal = toLocalInputValue(now, timeZone);

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("subtitle", { name: patient.nome_exibicao })}</p>
      </div>
      <ReadingForm
        unit={profile?.unidade_preferida ?? "mg/dL"}
        defaultMeasuredAt={nowLocal}
        maxMeasuredAt={nowLocal}
        suggestedContext={suggestMealContext(zonedParts(now, timeZone).hour)}
        cancelHref="/"
      />
    </div>
  );
}
