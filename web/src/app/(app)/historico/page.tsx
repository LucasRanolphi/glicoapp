import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { DemoBanner } from "@/components/DemoBanner";
import { ReadingList } from "@/components/ReadingList";
import type { GlucoseReading, GlucoseUnit } from "@/lib/glucose";
import { getSampleReadings } from "@/lib/sample-data";
import { requirePatient } from "@/lib/session";

const UNIT: GlucoseUnit = "mg/dL";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("history");
  return { title: t("title") };
}

export default async function HistoryPage() {
  await requirePatient();
  const t = await getTranslations("history");
  const format = await getFormatter();
  const readings = getSampleReadings();

  // Agrupa por dia no fuso do usuário (a chave é a data formatada por extenso).
  const groups = new Map<string, GlucoseReading[]>();
  for (const r of readings) {
    const day = format.dateTime(r.measuredAt, { weekday: "long", day: "numeric", month: "long" });
    groups.set(day, [...(groups.get(day) ?? []), r]);
  }

  return (
    <div className="flex flex-col gap-6">
      <DemoBanner />
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </div>

      {[...groups].map(([day, dayReadings]) => (
        <section key={day} className="flex flex-col gap-3">
          <h2 className="text-base font-semibold first-letter:uppercase">{day}</h2>
          <ReadingList readings={dayReadings} unit={UNIT} />
        </section>
      ))}
    </div>
  );
}
