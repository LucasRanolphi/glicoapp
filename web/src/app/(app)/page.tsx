import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { DemoBanner } from "@/components/DemoBanner";
import { RangeBadge } from "@/components/RangeBadge";
import { ReadingList } from "@/components/ReadingList";
import { classify, formatGlucose, type GlucoseUnit } from "@/lib/glucose";
import { getSampleReadings } from "@/lib/sample-data";
import { requirePatient } from "@/lib/session";

const UNIT: GlucoseUnit = "mg/dL";

export default async function HomePage() {
  const patient = await requirePatient();
  const t = await getTranslations();
  const format = await getFormatter();
  const locale = await getLocale();

  const now = new Date();
  const readings = getSampleReadings(now);
  const [latest] = readings;
  const last24h = readings.filter((r) => now.getTime() - r.measuredAt.getTime() <= 24 * 3600_000);

  return (
    <div className="flex flex-col gap-6">
      <DemoBanner />

      <h1 className="text-2xl font-semibold">
        {t("home.greeting", { name: patient.nome_exibicao })}
      </h1>

      <section
        aria-labelledby="ultima"
        className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5"
      >
        <h2 id="ultima" className="text-sm font-bold uppercase tracking-wider text-muted">
          {t("home.lastReading")}
        </h2>
        <p className="flex items-baseline gap-2">
          <span className="font-num text-6xl font-semibold leading-none tabular-nums">
            {formatGlucose(latest.valueMgdl, UNIT, locale)}
          </span>
          <span className="text-muted">{UNIT}</span>
        </p>
        <RangeBadge range={classify(latest.valueMgdl)} />
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
          <span>{t(`context.${latest.context}`)}</span>
          <time dateTime={latest.measuredAt.toISOString()} className="font-num tabular-nums">
            {format.relativeTime(latest.measuredAt, now)}
          </time>
          <span>{t("home.recordedBy", { name: latest.recordedBy })}</span>
        </p>
      </section>

      <section aria-labelledby="ultimas24" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="ultimas24" className="text-lg font-semibold">
            {t("home.last24h")}
          </h2>
          <span className="text-sm text-muted">
            {t("home.readingsCount", { count: last24h.length })}
          </span>
        </div>
        <ReadingList readings={last24h} unit={UNIT} />
        <Link
          href="/historico"
          className="inline-flex min-h-11 w-fit items-center font-bold text-primary underline-offset-4 hover:underline"
        >
          {t("home.seeHistory")} <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}
