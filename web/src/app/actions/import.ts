"use server";

import { revalidatePath } from "next/cache";
import { duplicateKey, MAX_IMPORT_POINTS } from "@/lib/csv";
import { isPlausible } from "@/lib/glucose";
import { requirePatient } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export interface ImportResult {
  error?: string;
  imported?: number;
  duplicates?: number;
  invalid?: number;
}

const CHUNK = 500;

/**
 * Grava as medições lidas do arquivo. Tudo é conferido de novo aqui:
 * data válida e não futura, valor entre 20 e 600 mg/dL, e sem repetir
 * medições que já existem (mesmo minuto e mesmo valor).
 */
export async function importReadings(payload: string): Promise<ImportResult> {
  const patient = await requirePatient();

  let parsed: { fileName?: unknown; format?: unknown; points?: unknown };
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { error: "generic" };
  }
  const fileName = typeof parsed.fileName === "string" ? parsed.fileName.slice(0, 200) || "arquivo.csv" : "arquivo.csv";
  const format = parsed.format === "libreview" ? "libreview" : "generico";
  if (!Array.isArray(parsed.points)) return { error: "generic" };
  if (parsed.points.length > MAX_IMPORT_POINTS) return { error: "importTooBig" };

  const now = Date.now() + 5 * 60_000;
  const valid: [number, number][] = [];
  let invalid = 0;
  for (const p of parsed.points) {
    const ok =
      Array.isArray(p) &&
      Number.isFinite(p[0]) &&
      Number.isInteger(p[1]) &&
      p[0] > Date.UTC(2000, 0, 1) &&
      p[0] <= now &&
      isPlausible(p[1]);
    if (ok) valid.push([Math.floor(p[0] / 60_000) * 60_000, p[1]]);
    else invalid++;
  }
  if (valid.length === 0) return { error: "importNothing", invalid };

  // Medições que já existem no período do arquivo (de qualquer origem).
  const supabase = await createClient();
  const min = Math.min(...valid.map((p) => p[0]));
  const max = Math.max(...valid.map((p) => p[0]));
  const existing = new Set<string>();
  for (let offset = 0; ; offset += 1000) {
    const { data } = await supabase
      .from("glucose_readings")
      .select("medido_em, valor_mgdl")
      .eq("patient_id", patient.id)
      .gte("medido_em", new Date(min).toISOString())
      .lte("medido_em", new Date(max + 59_999).toISOString())
      .order("id")
      .range(offset, offset + 999)
      .overrideTypes<{ medido_em: string; valor_mgdl: number }[], { merge: false }>();
    for (const r of data ?? []) existing.add(duplicateKey(Date.parse(r.medido_em), r.valor_mgdl));
    if (!data || data.length < 1000) break;
  }

  const fresh: [number, number][] = [];
  let duplicates = 0;
  for (const [time, mgdl] of valid) {
    const key = duplicateKey(time, mgdl);
    if (existing.has(key)) duplicates++;
    else {
      existing.add(key); // também ignora repetidas dentro do próprio arquivo
      fresh.push([time, mgdl]);
    }
  }

  const { data: imp, error: impError } = await supabase
    .from("imports")
    .insert({
      patient_id: patient.id,
      arquivo_nome: fileName,
      formato: format,
      total: parsed.points.length,
      importados: fresh.length,
      duplicados: duplicates,
    })
    .select("id")
    .single<{ id: string }>();
  if (impError || !imp) return { error: "generic" };

  for (let i = 0; i < fresh.length; i += CHUNK) {
    const { error } = await supabase.from("glucose_readings").insert(
      fresh.slice(i, i + CHUNK).map(([time, mgdl]) => ({
        patient_id: patient.id,
        valor_mgdl: mgdl,
        medido_em: new Date(time).toISOString(),
        momento: "other",
        origem: "importacao",
        import_id: imp.id,
      })),
    );
    if (error) return { error: "importPartial", imported: i, duplicates, invalid };
  }

  revalidatePath("/", "layout");
  return { imported: fresh.length, duplicates, invalid };
}
