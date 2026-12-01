import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { detectLibreView, duplicateKey, parseCsv, parseDateTime, parseGeneric, parseLibreView } from "./csv";

const TZ = "America/Sao_Paulo";

describe("CSV", () => {
  it("separa colunas com aspas e ponto e vírgula", () => {
    expect(parseCsv('a;"b;c";"d ""e"""\n1;2;3\n')).toEqual([
      ["a", "b;c", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });

  it("lê datas nos três formatos", () => {
    expect(parseDateTime("11-27-2026 06:02", "MDY", TZ)?.toISOString()).toBe("2026-11-27T09:02:00.000Z");
    expect(parseDateTime("27/11/2026 06:02", "DMY", TZ)?.toISOString()).toBe("2026-11-27T09:02:00.000Z");
    expect(parseDateTime("2026-11-27T06:02:30", "YMD", TZ)?.toISOString()).toBe("2026-11-27T09:02:00.000Z");
    expect(parseDateTime("11/27/2026 6:02 PM", "MDY", TZ)?.toISOString()).toBe("2026-11-27T21:02:00.000Z");
    expect(parseDateTime("31/02/2026 06:02", "DMY", TZ)).toBeNull();
  });
});

describe("LibreView", () => {
  const text = readFileSync(resolve(__dirname, "../../../exemplos/libreview-exemplo.csv"), "utf8");
  const rows = parseCsv(text);

  it("reconhece o arquivo de exemplo", () => {
    const layout = detectLibreView(rows);
    expect(layout).toMatchObject({ headerRow: 1, timestamp: 2, type: 3, historic: 4, scan: 5, unit: "mg/dL", order: "MDY" });
  });

  it("lê as leituras automáticas e por escaneamento", () => {
    const result = parseLibreView(rows, detectLibreView(rows)!, TZ);
    expect(result.points).toHaveLength(14);
    expect(result.skipped).toBe(0);
    expect(result.points[0]).toEqual([Date.parse("2026-11-27T09:02:00Z"), 98]);
    expect(result.points[2]).toEqual([Date.parse("2026-11-27T09:25:00Z"), 104]);
  });

  it("reconhece o cabeçalho em português com dia primeiro", () => {
    const pt = parseCsv(
      "Dados de glicose\nDispositivo,Número de série,Carimbo de data/hora do dispositivo,Tipo de registro,Histórico de glicose mg/dL,Glicose de escaneamento mg/dL\nLibre,1,05-11-2026 08:00,0,120,\n",
    );
    const layout = detectLibreView(pt)!;
    expect(layout.order).toBe("DMY");
    expect(parseLibreView(pt, layout, TZ).points[0][0]).toBe(Date.parse("2026-11-05T11:00:00Z"));
  });
});

describe("formato genérico", () => {
  it("usa as colunas escolhidas e a unidade", () => {
    const rows = parseCsv("Data;Hora;Glicose\n27/11/2026;07:00;6,2\n27/11/2026;xx;5\n");
    const r = parseGeneric(rows, { hasHeader: true, dateCol: 0, timeCol: 1, valueCol: 2, unit: "mmol/L", order: "DMY" }, TZ);
    expect(r.points).toEqual([[Date.parse("2026-11-27T10:00:00Z"), 112]]);
    expect(r.skipped).toBe(1);
  });

  it("chave de duplicada ignora segundos", () => {
    expect(duplicateKey(Date.parse("2026-11-27T10:00:10Z"), 112)).toBe(duplicateKey(Date.parse("2026-11-27T10:00:50Z"), 112));
  });
});
