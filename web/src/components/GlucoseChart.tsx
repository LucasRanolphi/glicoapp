"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { fromMgdl, RANGE_SYMBOL, type GlucoseUnit, type RangeKey, type Targets } from "@/lib/glucose";

export interface ChartPoint {
  /** Instante em milissegundos. */
  t: number;
  /** Valor em mg/dL. */
  v: number;
  range: RangeKey;
  /** Momento já traduzido (ex.: "Jejum"). */
  context: string;
}

const RANGE_FILL: Record<RangeKey, string> = {
  veryLow: "var(--range-very-low)",
  low: "var(--range-low)",
  inRange: "var(--range-in)",
  high: "var(--range-high)",
  veryHigh: "var(--range-very-high)",
};

const HEIGHT = 320;
const MARGIN = { top: 16, right: 16, bottom: 36, left: 48 };
const DAY = 24 * 3600_000;

/**
 * Gráfico da glicemia ao longo do tempo (SVG, sem biblioteca).
 * - Faixa-alvo como banda de fundo; cada ponto com cor E formato da faixa.
 * - Passar o mouse/dedo mostra o valor mais próximo; com o teclado,
 *   as setas andam entre as medições e o leitor de tela anuncia o valor.
 */
export function GlucoseChart({
  points,
  start,
  end,
  targets,
  unit,
  locale,
  timeZone,
}: {
  points: ChartPoint[];
  start: number;
  end: number;
  targets: Targets;
  unit: GlucoseUnit;
  locale: string;
  timeZone: string;
}) {
  const t = useTranslations();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sorted = useMemo(() => [...points].sort((a, b) => a.t - b.t), [points]);

  const fmtValue = (mgdl: number) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: unit === "mmol/L" ? 1 : 0,
      maximumFractionDigits: unit === "mmol/L" ? 1 : 0,
    }).format(fromMgdl(mgdl, unit));
  const fmtDateTime = new Intl.DateTimeFormat(locale, {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Escala vertical: sempre mostra a faixa-alvo inteira.
  const maxV = Math.max(targets.veryHighAbove + 30, ...sorted.map((p) => p.v)) + 10;
  const minV = Math.max(0, Math.min(targets.veryLowBelow - 14, ...sorted.map((p) => p.v)) - 10);
  const plotW = width - MARGIN.left - MARGIN.right;
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (time: number) => MARGIN.left + ((time - start) / Math.max(1, end - start)) * plotW;
  const y = (v: number) => MARGIN.top + (1 - (v - minV) / (maxV - minV)) * plotH;

  // Marcas do eixo Y em números redondos da unidade escolhida.
  const yStep = unit === "mmol/L" ? 2 * 18.016 : 50;
  const yTicks: number[] = [];
  for (let v = Math.ceil(minV / yStep) * yStep; v <= maxV; v += yStep) yTicks.push(v);

  // Marcas do eixo X conforme a duração do período.
  const span = end - start;
  const xStep = span <= 1.5 * DAY ? 3 * 3600_000 : span <= 10 * DAY ? DAY : span <= 40 * DAY ? 5 * DAY : 15 * DAY;
  const xFmt = new Intl.DateTimeFormat(
    locale,
    span <= 1.5 * DAY ? { timeZone, hour: "2-digit", minute: "2-digit" } : { timeZone, day: "numeric", month: "short" },
  );
  const xTicks: number[] = [];
  const firstTick = Math.ceil(start / xStep) * xStep;
  for (let tick = firstTick; tick <= end; tick += xStep) xTicks.push(tick);

  const linePath = sorted.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const activePoint = active !== null ? sorted[active] : null;

  function nearestIndex(clientX: number, svg: SVGSVGElement) {
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * width;
    let best = 0;
    let bestDist = Infinity;
    sorted.forEach((p, i) => {
      const d = Math.abs(x(p.t) - px);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }

  function describe(p: ChartPoint) {
    return `${fmtValue(p.v)} ${unit} · ${t(`range.${p.range}`)} · ${p.context} · ${fmtDateTime.format(p.t)}`;
  }

  if (sorted.length === 0) {
    return <p className="rounded-xl border border-line bg-surface p-5 text-muted">{t("chart.empty")}</p>;
  }

  return (
    <div ref={wrapRef} className="relative rounded-xl border border-line bg-surface p-2">
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        className="block w-full touch-pan-y"
        role="application"
        aria-roledescription={t("chart.roleDescription")}
        aria-label={t("chart.label", { count: sorted.length })}
        tabIndex={0}
        onPointerMove={(e) => setActive(nearestIndex(e.clientX, e.currentTarget))}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((a) => a ?? sorted.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          const last = sorted.length - 1;
          const moves: Record<string, number> = {
            ArrowLeft: -1,
            ArrowRight: 1,
            Home: -Infinity,
            End: Infinity,
          };
          if (!(e.key in moves)) return;
          e.preventDefault();
          setActive((a) => Math.min(last, Math.max(0, (a ?? last) + moves[e.key])));
        }}
      >
        {/* Faixa-alvo */}
        <rect
          x={MARGIN.left}
          width={plotW}
          y={y(targets.highAbove)}
          height={y(targets.lowBelow) - y(targets.highAbove)}
          fill="var(--range-in)"
          opacity={0.1}
        />

        {/* Grade e eixo Y */}
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
            <text x={MARGIN.left - 8} y={y(v)} dy="0.35em" textAnchor="end" className="fill-muted font-num text-xs">
              {fmtValue(v)}
            </text>
          </g>
        ))}
        {[targets.lowBelow, targets.highAbove].map((v) => (
          <text
            key={`alvo-${v}`}
            x={width - MARGIN.right - 4}
            y={y(v)}
            dy={v === targets.highAbove ? "1.1em" : "-0.4em"}
            textAnchor="end"
            className="fill-muted font-num text-xs"
          >
            {fmtValue(v)}
          </text>
        ))}

        {/* Eixo X */}
        {xTicks.map((tick) => (
          <text
            key={tick}
            x={x(tick)}
            y={HEIGHT - MARGIN.bottom + 20}
            textAnchor="middle"
            className="fill-muted text-xs"
          >
            {xFmt.format(tick)}
          </text>
        ))}

        {/* Linha (só se não houver pontos demais) */}
        {sorted.length <= 400 && (
          <path d={linePath} fill="none" stroke="var(--muted)" strokeWidth={2} strokeLinejoin="round" opacity={0.5} />
        )}

        {/* Linha vertical do ponto ativo */}
        {activePoint && (
          <line
            x1={x(activePoint.t)}
            x2={x(activePoint.t)}
            y1={MARGIN.top}
            y2={HEIGHT - MARGIN.bottom}
            stroke="var(--ink)"
            strokeWidth={1}
          />
        )}

        {/* Pontos: cor + formato da faixa */}
        {sorted.map((p, i) => (
          <Marker key={`${p.t}-${i}`} cx={x(p.t)} cy={y(p.v)} range={p.range} big={i === active} dense={sorted.length > 400} />
        ))}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 rounded-lg border border-line bg-surface px-3 py-2 shadow-sm"
          style={{
            left: Math.min(Math.max(8, x(activePoint.t) - 90), width - 200),
          }}
        >
          <p className="font-num text-lg font-bold tabular-nums">
            {fmtValue(activePoint.v)} <span className="text-sm font-normal text-muted">{unit}</span>
          </p>
          <p className="text-sm">
            <span aria-hidden="true">{RANGE_SYMBOL[activePoint.range]} </span>
            {t(`range.${activePoint.range}`)} · {activePoint.context}
          </p>
          <p className="font-num text-sm text-muted tabular-nums">{fmtDateTime.format(activePoint.t)}</p>
        </div>
      )}

      {/* Anúncio para leitor de tela ao navegar com as setas */}
      <p className="sr-only" aria-live="polite">
        {activePoint ? describe(activePoint) : ""}
      </p>
    </div>
  );
}

/** Ponto da medição. O formato repete o símbolo da faixa (▼ ● ▲), para não depender só da cor. */
function Marker({ cx, cy, range, big, dense }: { cx: number; cy: number; range: RangeKey; big: boolean; dense: boolean }) {
  const s = big ? 8 : dense ? 4 : 6;
  const fill = RANGE_FILL[range];
  const ring = { stroke: "var(--surface)", strokeWidth: 2, paintOrder: "stroke" as const };
  if (range === "inRange") return <circle cx={cx} cy={cy} r={s - 1} fill={fill} {...ring} />;
  const down = range === "low" || range === "veryLow";
  const tri = down
    ? `${cx - s},${cy - s * 0.8} ${cx + s},${cy - s * 0.8} ${cx},${cy + s}`
    : `${cx - s},${cy + s * 0.8} ${cx + s},${cy + s * 0.8} ${cx},${cy - s}`;
  const extreme = range === "veryLow" || range === "veryHigh";
  return (
    <g>
      <polygon points={tri} fill={fill} {...ring} />
      {extreme && (
        <line
          x1={cx - s}
          x2={cx + s}
          y1={down ? cy + s + 3 : cy - s - 3}
          y2={down ? cy + s + 3 : cy - s - 3}
          stroke={fill}
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
