import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { FormNotice } from "@/components/form";
import { RangeBadge } from "@/components/RangeBadge";
import { ReadingList } from "@/components/ReadingList";
import { alertFor, classify, formatGlucose } from "@/lib/glucose";
import { getReading, getTargets, listReadings } from "@/lib/readings";
import { getProfile, requirePatient } from "@/lib/session";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const patient = await requirePatient();
  const profile = await getProfile();
  const t = await getTranslations();
  const format = await getFormatter();
  const locale = await getLocale();
  const unit = profile?.unidade_preferida ?? "mg/dL";

  const now = new Date();
  const [readings, { targets, alerts }] = await Promise.all([
    listReadings(patient.id, { since: new Date(now.getTime() - 24 * 3600_000) }),
    getTargets(patient.id),
  ]);
  const latest = readings[0] ?? (await listReadings(patient.id, { limit: 1 }))[0];

  // Logo depois de registrar: confirmação e, se for o caso, aviso de saúde.
  const { registrada, convite } = await searchParams;
  const saved =
    typeof registrada === "string"
      ? (readings.find((r) => r.id === registrada) ?? (await getReading(registrada)))
      : null;
  const savedAlert = saved ? alertFor(saved.valueMgdl, alerts) : null;
  const savedValue = saved ? `${formatGlucose(saved.valueMgdl, unit, locale)} ${unit}` : "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">
          {t("home.greeting", { name: patient.nome_exibicao })}
        </h1>
        <Link
          href="/registrar"
          className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-5 font-bold text-on-primary hover:bg-primary-hover"
        >
          <span aria-hidden="true" className="text-xl leading-none">
            +
          </span>
          {t("home.registerButton")}
        </Link>
      </div>

      {convite === "aceito" && (
        <FormNotice>
          <p className="font-bold">{t("home.inviteAccepted", { name: patient.nome_exibicao })}</p>
        </FormNotice>
      )}

      {saved && (
        <FormNotice>
          <p className="font-bold">{t("home.saved", { value: savedValue })}</p>
          {savedAlert && <p className="mt-1">{t(`home.${savedAlert}Notice`)}</p>}
        </FormNotice>
      )}

      {latest ? (
        <section
          aria-labelledby="ultima"
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5"
        >
          <h2 id="ultima" className="text-sm font-bold uppercase tracking-wider text-muted">
            {t("home.lastReading")}
          </h2>
          <p className="flex items-baseline gap-2">
            <span className="font-num text-6xl font-semibold leading-none tabular-nums">
              {formatGlucose(latest.valueMgdl, unit, locale)}
            </span>
            <span className="text-muted">{unit}</span>
          </p>
          <RangeBadge range={classify(latest.valueMgdl, targets)} />
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
            <span>{t(`context.${latest.context}`)}</span>
            <time dateTime={latest.measuredAt.toISOString()} className="font-num tabular-nums">
              {format.relativeTime(latest.measuredAt, now)}
            </time>
            {latest.recordedBy && <span>{t("home.recordedBy", { name: latest.recordedBy })}</span>}
          </p>
        </section>
      ) : (
        <section className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-5">
          <h2 className="text-lg font-semibold">{t("home.emptyTitle")}</h2>
          <p className="text-muted">{t("home.emptyText")}</p>
        </section>
      )}

      {latest && (
        <section aria-labelledby="ultimas24" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="ultimas24" className="text-lg font-semibold">
              {t("home.last24h")}
            </h2>
            <span className="text-sm text-muted">
              {t("home.readingsCount", { count: readings.length })}
            </span>
          </div>
          {readings.length > 0 ? (
            <ReadingList readings={readings} unit={unit} targets={targets} />
          ) : (
            <p className="text-muted">{t("home.noneLast24h")}</p>
          )}
          <Link
            href="/historico"
            className="inline-flex min-h-11 w-fit items-center font-bold text-primary underline-offset-4 hover:underline"
          >
            {t("home.seeHistory")} <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}
    </div>
  );
}
