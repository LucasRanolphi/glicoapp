import { localInputToDate } from "./datetime";

export const PERIOD_PRESETS = ["1d", "7d", "30d", "90d"] as const;
export type PeriodKey = (typeof PERIOD_PRESETS)[number] | "custom";

const DAY_MS = 24 * 3600_000;
const PRESET_DAYS: Record<(typeof PERIOD_PRESETS)[number], number> = { "1d": 1, "7d": 7, "30d": 30, "90d": 90 };

export interface Period {
  key: PeriodKey;
  start: Date;
  end: Date;
  /** Datas "AAAA-MM-DD" do período personalizado (para preencher o formulário). */
  from?: string;
  to?: string;
}

/**
 * Lê o período da URL: ?periodo=7d, ou ?de=AAAA-MM-DD&ate=AAAA-MM-DD
 * (dias inteiros no fuso do usuário). Padrão: últimos 7 dias.
 */
export function parsePeriod(
  params: { periodo?: unknown; de?: unknown; ate?: unknown },
  now: Date,
  timeZone: string,
): Period {
  const { periodo, de, ate } = params;
  if (typeof de === "string" && typeof ate === "string") {
    const start = localInputToDate(`${de}T00:00`, timeZone);
    const endDay = localInputToDate(`${ate}T00:00`, timeZone);
    if (start && endDay && start <= endDay) {
      const end = new Date(Math.min(endDay.getTime() + DAY_MS, now.getTime()));
      return { key: "custom", start, end, from: de, to: ate };
    }
  }
  const key = (PERIOD_PRESETS as readonly string[]).includes(periodo as string)
    ? (periodo as (typeof PERIOD_PRESETS)[number])
    : "7d";
  return { key, start: new Date(now.getTime() - PRESET_DAYS[key] * DAY_MS), end: now };
}
