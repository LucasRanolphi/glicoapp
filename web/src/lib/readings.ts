import { cache } from "react";
import {
  DEFAULT_ALERT_THRESHOLDS,
  DEFAULT_TARGETS,
  isMealContext,
  type AlertThresholds,
  type GlucoseReading,
  type Targets,
} from "./glucose";
import { createClient } from "./supabase/server";

interface ReadingRow {
  id: string;
  valor_mgdl: number;
  medido_em: string;
  momento: string;
  origem: "manual" | "importacao";
  registrado_por: string | null;
}

const READING_COLUMNS = "id, valor_mgdl, medido_em, momento, origem, registrado_por";

/** Nomes (id → nome) de quem registrou. A regra do banco só mostra quem acompanha o mesmo paciente. */
export const getProfileNames = cache(async (ids: string): Promise<Map<string, string>> => {
  const list = ids.split(",").filter(Boolean);
  if (!list.length) return new Map();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, nome")
    .in("id", list)
    .overrideTypes<{ id: string; nome: string }[], { merge: false }>();
  return new Map((data ?? []).map((p) => [p.id, p.nome]));
});

async function toReadings(rows: ReadingRow[]): Promise<GlucoseReading[]> {
  const ids = [...new Set(rows.map((r) => r.registrado_por).filter((id): id is string => !!id))].sort();
  const names = await getProfileNames(ids.join(","));
  return rows.map((row) => ({
    id: row.id,
    valueMgdl: row.valor_mgdl,
    measuredAt: new Date(row.medido_em),
    context: isMealContext(row.momento) ? row.momento : "other",
    source: row.origem === "importacao" ? "import" : "manual",
    recordedBy: (row.registrado_por && names.get(row.registrado_por)) ?? null,
  }));
}

/** Medições do paciente, das mais recentes para as mais antigas. */
export async function listReadings(
  patientId: string,
  { since, until, limit = 500 }: { since?: Date; until?: Date; limit?: number } = {},
): Promise<GlucoseReading[]> {
  const supabase = await createClient();
  const rows: ReadingRow[] = [];

  // O Supabase devolve no máximo 1000 linhas por consulta: busca em páginas.
  for (let offset = 0; offset < limit; offset += PAGE_SIZE) {
    const to = Math.min(offset + PAGE_SIZE, limit) - 1;
    let query = supabase
      .from("glucose_readings")
      .select(READING_COLUMNS)
      .eq("patient_id", patientId)
      .order("medido_em", { ascending: false })
      .order("id")
      .range(offset, to);
    if (since) query = query.gte("medido_em", since.toISOString());
    if (until) query = query.lt("medido_em", until.toISOString());

    const { data } = await query.overrideTypes<ReadingRow[], { merge: false }>();
    rows.push(...(data ?? []));
    if (!data || data.length < to - offset + 1) break;
  }

  return toReadings(rows);
}

const PAGE_SIZE = 1000;

/** Teto de medições num período do gráfico (90 dias de sensor ≈ 8 640). */
export const MAX_PERIOD_READINGS = 20_000;

/** Uma medição pelo id (só se o usuário tiver acesso a ela). */
export async function getReading(id: string): Promise<GlucoseReading | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("glucose_readings")
    .select(READING_COLUMNS)
    .eq("id", id)
    .maybeSingle<ReadingRow>();
  return data ? (await toReadings([data]))[0] : null;
}

interface TargetsRow {
  muito_baixo_abaixo_de: number;
  baixo_abaixo_de: number;
  alto_acima_de: number;
  muito_alto_acima_de: number;
  alerta_abaixo_de: number;
  alerta_acima_de: number;
}

/** Faixas e limites de alerta do paciente (os padrões, se não houver registro). */
export const getTargets = cache(
  async (patientId: string): Promise<{ targets: Targets; alerts: AlertThresholds }> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("targets")
      .select(
        "muito_baixo_abaixo_de, baixo_abaixo_de, alto_acima_de, muito_alto_acima_de, alerta_abaixo_de, alerta_acima_de",
      )
      .eq("patient_id", patientId)
      .maybeSingle<TargetsRow>();
    if (!data) return { targets: DEFAULT_TARGETS, alerts: DEFAULT_ALERT_THRESHOLDS };
    return {
      targets: {
        veryLowBelow: data.muito_baixo_abaixo_de,
        lowBelow: data.baixo_abaixo_de,
        highAbove: data.alto_acima_de,
        veryHighAbove: data.muito_alto_acima_de,
      },
      alerts: { below: data.alerta_abaixo_de, above: data.alerta_acima_de },
    };
  },
);
