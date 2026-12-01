/**
 * Regras de domínio da glicemia.
 *
 * Convenção: todo valor é armazenado e calculado em mg/dL (inteiro).
 * mmol/L existe só na entrada e na exibição.
 */

export type GlucoseUnit = "mg/dL" | "mmol/L";
export const GLUCOSE_UNITS: readonly GlucoseUnit[] = ["mg/dL", "mmol/L"];

/** Fator de conversão: 1 mmol/L de glicose = 18,016 mg/dL. */
export const MGDL_PER_MMOL = 18.016;

/** Faixa de valores aceitos sem pedir confirmação (glicosímetros mostram "LO"/"HI" fora dela). */
export const PLAUSIBLE_MIN_MGDL = 20;
export const PLAUSIBLE_MAX_MGDL = 600;

export function toMgdl(value: number, unit: GlucoseUnit): number {
  return Math.round(unit === "mmol/L" ? value * MGDL_PER_MMOL : value);
}

/** Converte de mg/dL para a unidade pedida. mmol/L sai com 1 casa decimal. */
export function fromMgdl(mgdl: number, unit: GlucoseUnit): number {
  if (unit === "mg/dL") return Math.round(mgdl);
  return Math.round((mgdl / MGDL_PER_MMOL) * 10) / 10;
}

export function formatGlucose(mgdl: number, unit: GlucoseUnit, locale: string): string {
  const digits = unit === "mmol/L" ? 1 : 0;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(fromMgdl(mgdl, unit));
}

export function isPlausible(mgdl: number): boolean {
  return Number.isFinite(mgdl) && mgdl >= PLAUSIBLE_MIN_MGDL && mgdl <= PLAUSIBLE_MAX_MGDL;
}

/* ---------- Faixas ---------- */

export type RangeKey = "veryLow" | "low" | "inRange" | "high" | "veryHigh";
export const RANGE_KEYS: readonly RangeKey[] = ["veryLow", "low", "inRange", "high", "veryHigh"];

/** Símbolo que acompanha a cor de cada faixa (a cor nunca aparece sozinha). */
export const RANGE_SYMBOL: Record<RangeKey, string> = {
  veryLow: "▼▼",
  low: "▼",
  inRange: "●",
  high: "▲",
  veryHigh: "▲▲",
};

/**
 * Limites das faixas, em mg/dL.
 * Padrão: Consenso Internacional de Tempo no Alvo (2019) / ADA.
 */
export interface Targets {
  /** Abaixo disto: hipoglicemia grave (nível 2). */
  veryLowBelow: number;
  /** Abaixo disto: hipoglicemia (nível 1). Também é o início do alvo. */
  lowBelow: number;
  /** Acima disto: alto. Também é o fim do alvo. */
  highAbove: number;
  /** Acima disto: muito alto. */
  veryHighAbove: number;
}

export const DEFAULT_TARGETS: Targets = {
  veryLowBelow: 54,
  lowBelow: 70,
  highAbove: 180,
  veryHighAbove: 250,
};

/** Os limites precisam estar em ordem crescente e dentro da faixa plausível. */
export function areTargetsValid(t: Targets): boolean {
  const values = [t.veryLowBelow, t.lowBelow, t.highAbove, t.veryHighAbove];
  return (
    values.every((v) => Number.isInteger(v) && isPlausible(v)) &&
    t.veryLowBelow < t.lowBelow &&
    t.lowBelow < t.highAbove &&
    t.highAbove < t.veryHighAbove
  );
}

export function classify(mgdl: number, targets: Targets = DEFAULT_TARGETS): RangeKey {
  if (mgdl < targets.veryLowBelow) return "veryLow";
  if (mgdl < targets.lowBelow) return "low";
  if (mgdl <= targets.highAbove) return "inRange";
  if (mgdl <= targets.veryHighAbove) return "high";
  return "veryHigh";
}

/* ---------- Alertas ---------- */

export interface AlertThresholds {
  /** Alerta quando o valor for menor que isto. */
  below: number;
  /** Alerta quando o valor for maior que isto. */
  above: number;
}

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = { below: 70, above: 250 };

export type AlertKind = "hypo" | "hyper";

/** Retorna o tipo de alerta que o valor dispara, ou null. */
export function alertFor(
  mgdl: number,
  thresholds: AlertThresholds = DEFAULT_ALERT_THRESHOLDS,
): AlertKind | null {
  if (mgdl < thresholds.below) return "hypo";
  if (mgdl > thresholds.above) return "hyper";
  return null;
}

/* ---------- Momento da medição ---------- */

export const MEAL_CONTEXTS = [
  "fasting",
  "beforeBreakfast",
  "afterBreakfast",
  "beforeLunch",
  "afterLunch",
  "beforeDinner",
  "afterDinner",
  "bedtime",
  "overnight",
  "other",
] as const;

export type MealContext = (typeof MEAL_CONTEXTS)[number];

export function isMealContext(value: unknown): value is MealContext {
  return typeof value === "string" && (MEAL_CONTEXTS as readonly string[]).includes(value);
}

/**
 * Sugere o momento da medição pela hora do dia (0–23), no fuso do usuário.
 * É só uma sugestão: a pessoa pode trocar no formulário.
 */
export function suggestMealContext(hour: number): MealContext {
  if (hour < 5) return "overnight";
  if (hour < 8) return "fasting";
  if (hour < 10) return "afterBreakfast";
  if (hour < 12) return "beforeLunch";
  if (hour < 15) return "afterLunch";
  if (hour < 18) return "other";
  if (hour < 20) return "beforeDinner";
  if (hour < 22) return "afterDinner";
  return "bedtime";
}

/**
 * Lê o valor digitado ("112", "6,2", "6.2") na unidade dada e devolve mg/dL
 * inteiro, ou null se não for um número. Não confere a faixa plausível.
 */
export function parseGlucoseInput(raw: string, unit: GlucoseUnit): number | null {
  const text = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) return null;
  return toMgdl(value, unit);
}

/* ---------- Registro ---------- */

export interface GlucoseReading {
  id: string;
  valueMgdl: number;
  measuredAt: Date;
  context: MealContext;
  source: "manual" | "import";
  /** Nome de quem registrou (paciente ou cuidador), ou null se não for possível mostrar. */
  recordedBy: string | null;
}
