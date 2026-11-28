import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { classify, formatGlucose, type GlucoseReading, type GlucoseUnit } from "@/lib/glucose";
import { RangeBadge } from "./RangeBadge";

/** Lista de medições. Cada linha: horário, valor, momento, faixa e quem registrou. */
export async function ReadingList({
  readings,
  unit,
}: {
  readings: GlucoseReading[];
  unit: GlucoseUnit;
}) {
  const t = await getTranslations();
  const format = await getFormatter();
  const locale = await getLocale();

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {readings.map((r) => (
        <li key={r.id} className="grid grid-cols-[4rem_1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3">
          <time
            dateTime={r.measuredAt.toISOString()}
            className="font-num text-sm text-muted tabular-nums"
          >
            {format.dateTime(r.measuredAt, { hour: "2-digit", minute: "2-digit" })}
          </time>
          <div className="min-w-0">
            <p className="flex items-baseline gap-1.5">
              <span className="font-num text-2xl font-semibold tabular-nums">
                {formatGlucose(r.valueMgdl, unit, locale)}
              </span>
              <span className="text-sm text-muted">{unit}</span>
            </p>
            <p className="truncate text-sm text-muted">
              {t(`context.${r.context}`)} · {t("home.recordedBy", { name: r.recordedBy })}
            </p>
          </div>
          <RangeBadge range={classify(r.valueMgdl)} size="sm" />
        </li>
      ))}
    </ul>
  );
}
