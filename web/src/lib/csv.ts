/**
 * Leitura de arquivos CSV de glicosímetros e sensores.
 * Roda no navegador (a pessoa vê a prévia antes de importar) e não depende
 * do servidor. O servidor confere tudo de novo ao gravar.
 */
import { localInputToDate } from "./datetime";
import { parseGlucoseInput, type GlucoseUnit } from "./glucose";

export type CsvRow = string[];

/** Separa as colunas, respeitando aspas. Detecta "," ou ";" como separador. */
export function parseCsv(text: string): CsvRow[] {
  const clean = text.replace(/^﻿/, "");
  const firstLines = clean.split(/\r?\n/, 3).join("\n");
  const delimiter = (firstLines.match(/;/g)?.length ?? 0) > (firstLines.match(/,/g)?.length ?? 0) ? ";" : ",";

  const rows: CsvRow[] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

export type DateOrder = "DMY" | "MDY" | "YMD";

/**
 * Lê data e hora como "27-11-2026 06:02", "11/27/2026 6:02 PM" ou
 * "2026-11-27T06:02". A hora é a do relógio no fuso dado.
 */
export function parseDateTime(text: string, order: DateOrder, timeZone: string): Date | null {
  const m = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})[T\s]+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/.exec(text.trim());
  if (!m) return null;
  const [a, b, c] = [m[1], m[2], m[3]].map(Number);
  const [y, month, day] = order === "YMD" ? [a, b, c] : order === "DMY" ? [c, b, a] : [c, a, b];
  const year = y < 100 ? y + 2000 : y;
  let hour = Number(m[4]);
  const minute = Number(m[5]);
  const ampm = m[6]?.toUpperCase();
  if (ampm === "PM" && hour < 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  return localInputToDate(`${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`, timeZone);
}

/** Uma medição lida do arquivo: instante (ms) e valor em mg/dL. */
export type ImportedPoint = [time: number, mgdl: number];

export interface ParseResult {
  points: ImportedPoint[];
  /** Linhas de medição que não deu para ler (data ou valor inválidos). */
  skipped: number;
}

/* ---------- LibreView (FreeStyle Libre) ---------- */

const LIBRE_COLUMNS = {
  timestamp: ["device timestamp", "carimbo de data/hora do dispositivo", "data/hora do dispositivo"],
  type: ["record type", "tipo de registro"],
  historic: ["historic glucose", "histórico de glicose", "glicose histórica"],
  scan: ["scan glucose", "glicose de escaneamento", "glicose escaneada"],
};

export interface LibreViewLayout {
  headerRow: number;
  timestamp: number;
  type: number;
  historic: number;
  scan: number;
  unit: GlucoseUnit;
  order: DateOrder;
}

/** Reconhece o arquivo do LibreView (cabeçalho em inglês ou português). */
export function detectLibreView(rows: CsvRow[]): LibreViewLayout | null {
  for (let h = 0; h < Math.min(rows.length, 3); h++) {
    const header = rows[h].map((c) => c.toLowerCase());
    const find = (names: string[]) => header.findIndex((c) => names.some((n) => c.startsWith(n)));
    const timestamp = find(LIBRE_COLUMNS.timestamp);
    const type = find(LIBRE_COLUMNS.type);
    const historic = find(LIBRE_COLUMNS.historic);
    const scan = find(LIBRE_COLUMNS.scan);
    if (timestamp < 0 || type < 0 || (historic < 0 && scan < 0)) continue;

    const unitCol = header[historic >= 0 ? historic : scan];
    const unit: GlucoseUnit = unitCol.includes("mmol") ? "mmol/L" : "mg/dL";
    // Data com o mês primeiro (padrão americano), a não ser que algum
    // "primeiro número" passe de 12 ou o cabeçalho esteja em português.
    const firsts = rows.slice(h + 1, h + 200).map((r) => Number(/^(\d{1,2})[-/.]/.exec(r[timestamp] ?? "")?.[1]));
    const portuguese = rows[h][timestamp].toLowerCase().startsWith("carimbo") || rows[h][timestamp].toLowerCase().startsWith("data");
    const order: DateOrder = firsts.some((n) => n > 12) || portuguese ? "DMY" : "MDY";
    return { headerRow: h, timestamp, type, historic, scan, unit, order };
  }
  return null;
}

/** Leituras automáticas (tipo 0) e por escaneamento (tipo 1). Os outros tipos são ignorados. */
export function parseLibreView(rows: CsvRow[], layout: LibreViewLayout, timeZone: string): ParseResult {
  const points: ImportedPoint[] = [];
  let skipped = 0;
  for (const row of rows.slice(layout.headerRow + 1)) {
    const type = row[layout.type];
    if (type !== "0" && type !== "1") continue;
    const raw = type === "0" ? row[layout.historic] : row[layout.scan];
    const when = parseDateTime(row[layout.timestamp] ?? "", layout.order, timeZone);
    const mgdl = raw ? parseGlucoseInput(raw, layout.unit) : null;
    if (!when || mgdl === null) skipped++;
    else points.push([when.getTime(), mgdl]);
  }
  return { points, skipped };
}

/* ---------- Formato genérico (a pessoa escolhe as colunas) ---------- */

export interface GenericMapping {
  hasHeader: boolean;
  /** Coluna com a data (ou data e hora juntas). */
  dateCol: number;
  /** Coluna com a hora, ou -1 se a hora estiver junto da data. */
  timeCol: number;
  valueCol: number;
  unit: GlucoseUnit;
  order: DateOrder;
}

export function parseGeneric(rows: CsvRow[], map: GenericMapping, timeZone: string): ParseResult {
  const points: ImportedPoint[] = [];
  let skipped = 0;
  for (const row of rows.slice(map.hasHeader ? 1 : 0)) {
    const text = map.timeCol >= 0 ? `${row[map.dateCol] ?? ""} ${row[map.timeCol] ?? ""}` : (row[map.dateCol] ?? "");
    const when = parseDateTime(text, map.order, timeZone);
    const mgdl = parseGlucoseInput(row[map.valueCol] ?? "", map.unit);
    if (!when || mgdl === null) skipped++;
    else points.push([when.getTime(), mgdl]);
  }
  return { points, skipped };
}

/** Limite de medições por arquivo (cerca de 10 meses de sensor). */
export const MAX_IMPORT_POINTS = 30_000;

/** Chave para achar duplicadas: minuto + valor. */
export function duplicateKey(time: number, mgdl: number): string {
  return `${Math.floor(time / 60_000)}:${mgdl}`;
}
