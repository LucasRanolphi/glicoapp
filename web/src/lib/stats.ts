import { classify, DEFAULT_TARGETS, type GlucoseReading, type RangeKey, type Targets } from "./glucose";

export interface ReadingStats {
  count: number;
  /** Média em mg/dL (inteira), ou null sem medições. */
  meanMgdl: number | null;
  /** Percentual (0–100, inteiro) de medições em cada faixa. */
  percent: Record<RangeKey, number>;
}

/**
 * Resumo de um período. O "% no alvo" aqui é por medição (de ponta de dedo).
 * O "tempo no alvo" do consenso internacional usa sensor contínuo. Com poucas
 * medições por dia, ele é uma aproximação.
 */
export function computeStats(readings: GlucoseReading[], targets: Targets = DEFAULT_TARGETS): ReadingStats {
  const counts: Record<RangeKey, number> = { veryLow: 0, low: 0, inRange: 0, high: 0, veryHigh: 0 };
  let sum = 0;
  for (const r of readings) {
    counts[classify(r.valueMgdl, targets)]++;
    sum += r.valueMgdl;
  }
  const n = readings.length;
  const pct = (c: number) => (n === 0 ? 0 : Math.round((c / n) * 100));
  return {
    count: n,
    meanMgdl: n === 0 ? null : Math.round(sum / n),
    percent: {
      veryLow: pct(counts.veryLow),
      low: pct(counts.low),
      inRange: pct(counts.inRange),
      high: pct(counts.high),
      veryHigh: pct(counts.veryHigh),
    },
  };
}
