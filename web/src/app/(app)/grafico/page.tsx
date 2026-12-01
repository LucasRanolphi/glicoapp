import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { GlucoseChart } from "@/components/GlucoseChart";
import { RangeBadge } from "@/components/RangeBadge";
import { DEFAULT_TIME_ZONE } from "@/i18n/config";
import { classify, formatGlucose, RANGE_KEYS, RANGE_SYMBOL } from "@/lib/glucose";
import { parsePeriod, PERIOD_PRESETS } from "@/lib/periods";
import { getTargets, listReadings, MAX_PERIOD_READINGS } from "@/lib/readings";
import { getProfile, requirePatient } from "@/lib/session";
import { computeStats } from "@/lib/stats";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("chart");
  return { title: t("title") };
}

export default async function ChartPage({ searchParams }: PageProps<"/grafico">) {
  const patient = await requirePatient();
  const profile = await getProfile();
  const t = await getTranslations();
  const format = await getFormatter();
  const locale = await getLocale();
  const unit = profile?.unidade_preferida ?? "mg/dL";
  const timeZone = profile?.fuso_horario ?? DEFAULT_TIME_ZONE;

  const period = parsePeriod(await searchParams, new Date(), timeZone);
  const [readings, { targets }] = await Promise.all([
    listReadings(patient.id, { since: period.start, until: period.end, limit: MAX_PERIOD_READINGS }),
    getTargets(patient.id),
  ]);
  const stats = computeStats(readings, targets);
  const fmt = (mgdl: number) => formatGlucose(mgdl, unit, locale);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("chart.title")}</h1>
        <p className="text-muted">{t("chart.subtitle", { name: patient.nome_exibicao })}</p>
      </div>

      {/* Filtro de período: uma linha acima de tudo o que ele afeta */}
      <nav aria-label={t("chart.periodLabel")} className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2">
          {PERIOD_PRESETS.map((key) => (
            <li key={key}>
              <Link
                href={`/grafico?periodo=${key}`}
                aria-current={period.key === key ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-lg border border-field bg-surface px-4 font-bold aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
              >
                {t(`chart.presets.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
        <details open={period.key === "custom"} className="rounded-lg border border-line bg-surface px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-primary">
            {t("chart.custom")}
          </summary>
          <form action="/grafico" className="flex flex-wrap items-end gap-4 pb-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">{t("chart.from")}</span>
              <input
                type="date"
                name="de"
                required
                defaultValue={period.from}
                className="min-h-12 rounded-lg border border-field bg-surface px-3"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">{t("chart.to")}</span>
              <input
                type="date"
                name="ate"
                required
                defaultValue={period.to}
                className="min-h-12 rounded-lg border border-field bg-surface px-3"
              />
            </label>
            <button
              type="submit"
              className="min-h-12 rounded-lg bg-primary px-5 font-bold text-on-primary hover:bg-primary-hover"
            >
              {t("chart.apply")}
            </button>
          </form>
        </details>
      </nav>

      {/* Resumo do período */}
      <section aria-labelledby="resumo" className="flex flex-col gap-3">
        <h2 id="resumo" className="sr-only">
          {t("chart.summary")}
        </h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface p-4">
            <dt className="text-sm font-bold text-muted">{t("chart.inRange")}</dt>
            <dd className="font-num text-4xl font-semibold tabular-nums">{stats.count ? `${stats.percent.inRange}%` : "—"}</dd>
            <dd className="text-sm text-muted">{t("chart.inRangeHint")}</dd>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4">
            <dt className="text-sm font-bold text-muted">{t("chart.mean")}</dt>
            <dd className="font-num text-4xl font-semibold tabular-nums">
              {stats.meanMgdl !== null ? fmt(stats.meanMgdl) : "—"}{" "}
              <span className="text-base font-normal text-muted">{unit}</span>
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4">
            <dt className="text-sm font-bold text-muted">{t("chart.count")}</dt>
            <dd className="font-num text-4xl font-semibold tabular-nums">{stats.count}</dd>
          </div>
        </dl>
        {stats.count > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label={t("chart.distribution")}>
            {RANGE_KEYS.map((key) => (
              <li key={key} className="flex items-center gap-2">
                <RangeBadge range={key} size="sm" />
                <span className="font-num font-bold tabular-nums">{stats.percent[key]}%</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="grafico" className="flex flex-col gap-3">
        <h2 id="grafico" className="text-lg font-semibold">
          {t("chart.chartTitle")}
        </h2>
        <p className="text-sm text-muted">
          {t("chart.howTo", { low: fmt(targets.lowBelow), high: fmt(targets.highAbove), unit })}
        </p>
        <GlucoseChart
          points={readings.map((r) => ({
            t: r.measuredAt.getTime(),
            v: r.valueMgdl,
            range: classify(r.valueMgdl, targets),
            context: t(`context.${r.context}`),
          }))}
          start={period.start.getTime()}
          end={period.end.getTime()}
          targets={targets}
          unit={unit}
          locale={locale}
          timeZone={timeZone}
        />
        {/* Legenda: formato + cor + texto */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          {RANGE_KEYS.map((key) => (
            <li key={key}>
              <span aria-hidden="true" className={`font-bold ${RANGE_LEGEND_CLASS[key]}`}>
                {RANGE_SYMBOL[key]}
              </span>{" "}
              {t(`range.${key}`)}
            </li>
          ))}
        </ul>
      </section>

      {/* Os mesmos dados em tabela (leitor de tela e conferência) */}
      {readings.length > 0 && (
        <details className="rounded-lg border border-line bg-surface px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-primary">
            {t("chart.tableToggle", { count: readings.length })}
          </summary>
          <div className="max-h-96 overflow-auto pb-2">
            <table className="w-full text-left">
              <caption className="sr-only">{t("chart.chartTitle")}</caption>
              <thead>
                <tr className="border-b border-line text-sm text-muted">
                  <th scope="col" className="py-2 pr-4">{t("reading.time")}</th>
                  <th scope="col" className="py-2 pr-4">{t("reading.value")}</th>
                  <th scope="col" className="py-2 pr-4">{t("reading.context")}</th>
                  <th scope="col" className="py-2">{t("reading.range")}</th>
                </tr>
              </thead>
              <tbody>
                {readings.slice(0, 1000).map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4 font-num tabular-nums">
                      {format.dateTime(r.measuredAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="py-2 pr-4 font-num font-bold tabular-nums">
                      {fmt(r.valueMgdl)} <span className="font-normal text-muted">{unit}</span>
                    </td>
                    <td className="py-2 pr-4">{t(`context.${r.context}`)}</td>
                    <td className="py-2">
                      <RangeBadge range={classify(r.valueMgdl, targets)} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}

const RANGE_LEGEND_CLASS = {
  veryLow: "text-range-very-low",
  low: "text-range-low",
  inRange: "text-range-in",
  high: "text-range-high",
  veryHigh: "text-range-very-high",
} as const;
