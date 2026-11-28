import type { GlucoseReading, MealContext } from "./glucose";

/**
 * Dados FICTÍCIOS de demonstração, usados até existir o banco de dados (etapa 2).
 * Paciente: Ana. Cuidador: Carlos (pai).
 */
export const SAMPLE_PATIENT_NAME = "Ana";

const SAMPLE: Array<[minutesAgo: number, mgdl: number, context: MealContext, by: string]> = [
  [35, 112, "fasting", "Ana"],
  [7 * 60, 58, "overnight", "Carlos"],
  [9 * 60, 148, "bedtime", "Ana"],
  [11 * 60, 262, "afterDinner", "Ana"],
  [13 * 60, 131, "beforeDinner", "Carlos"],
  [17 * 60, 66, "afterLunch", "Ana"],
  [19 * 60, 104, "beforeLunch", "Ana"],
  [22 * 60, 184, "afterBreakfast", "Ana"],
  [24 * 60, 98, "fasting", "Ana"],
  [33 * 60, 121, "bedtime", "Carlos"],
  [36 * 60, 205, "afterDinner", "Ana"],
  [41 * 60, 89, "afterLunch", "Ana"],
  [43 * 60, 76, "beforeLunch", "Ana"],
  [48 * 60, 102, "fasting", "Ana"],
  [57 * 60, 49, "bedtime", "Carlos"],
  [60 * 60, 170, "afterDinner", "Ana"],
  [72 * 60, 94, "fasting", "Ana"],
];

export function getSampleReadings(now: Date = new Date()): GlucoseReading[] {
  return SAMPLE.map(([minutesAgo, valueMgdl, context, recordedBy], i) => ({
    id: `exemplo-${i}`,
    valueMgdl,
    measuredAt: new Date(now.getTime() - minutesAgo * 60_000),
    context,
    source: "manual" as const,
    recordedBy,
  }));
}
