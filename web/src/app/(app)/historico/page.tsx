import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { FormNotice } from "@/components/form";
import { ReadingList } from "@/components/ReadingList";
import type { GlucoseReading } from "@/lib/glucose";
import { getTargets, listReadings } from "@/lib/readings";
import { getProfile, requirePatient } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("history");
  return { title: t("title") };
}

export default async function HistoryPage({ searchParams }: PageProps<"/historico">) {
  const patient = await requirePatient();
  const profile = await getProfile();
  const t = await getTranslations("history");
  const format = await getFormatter();
  const unit = profile?.unidade_preferida ?? "mg/dL";
  const [readings, { targets }] = await Promise.all([
    listReadings(patient.id),
    getTargets(patient.id),
  ]);
  const { apagada, alterada } = await searchParams;

  // Agrupa por dia no fuso do usuário (a chave é a data formatada por extenso).
  const groups = new Map<string, GlucoseReading[]>();
  for (const r of readings) {
    const day = format.dateTime(r.measuredAt, { weekday: "long", day: "numeric", month: "long" });
    groups.set(day, [...(groups.get(day) ?? []), r]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{readings.length > 0 ? t("tapToEdit") : t("subtitle")}</p>
      </div>

      {apagada && (
        <FormNotice>
          <p>{t("deleted")}</p>
        </FormNotice>
      )}
      {alterada && (
        <FormNotice>
          <p>{t("updated")}</p>
        </FormNotice>
      )}

      {readings.length === 0 && (
        <p>
          {t("empty")}{" "}
          <Link href="/registrar" className="font-bold text-primary underline underline-offset-4">
            {t("registerFirst")}
          </Link>
        </p>
      )}

      {[...groups].map(([day, dayReadings]) => (
        <section key={day} className="flex flex-col gap-3">
          <h2 className="text-base font-semibold first-letter:uppercase">{day}</h2>
          <ReadingList readings={dayReadings} unit={unit} targets={targets} />
        </section>
      ))}
    </div>
  );
}
