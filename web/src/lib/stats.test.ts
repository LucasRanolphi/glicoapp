import { describe, expect, it } from "vitest";
import type { GlucoseReading } from "./glucose";
import { parsePeriod } from "./periods";
import { computeStats } from "./stats";

const reading = (valueMgdl: number): GlucoseReading => ({
  id: String(valueMgdl),
  valueMgdl,
  measuredAt: new Date(),
  context: "other",
  source: "manual",
  recordedBy: null,
});

describe("resumo do período", () => {
  it("calcula média e percentuais por faixa", () => {
    const s = computeStats([50, 65, 100, 120, 200, 300].map(reading));
    expect(s.count).toBe(6);
    expect(s.meanMgdl).toBe(139);
    expect(s.percent).toEqual({ veryLow: 17, low: 17, inRange: 33, high: 17, veryHigh: 17 });
  });

  it("sem medições", () => {
    const s = computeStats([]);
    expect(s.meanMgdl).toBeNull();
    expect(s.percent.inRange).toBe(0);
  });

  it("usa as metas do paciente", () => {
    const s = computeStats([reading(150)], { veryLowBelow: 54, lowBelow: 70, highAbove: 140, veryHighAbove: 250 });
    expect(s.percent.high).toBe(100);
  });
});

describe("período do gráfico", () => {
  const now = new Date("2026-11-30T15:00:00Z");
  const tz = "America/Sao_Paulo";

  it("usa 7 dias por padrão e aceita os atalhos", () => {
    expect(parsePeriod({}, now, tz).key).toBe("7d");
    const p = parsePeriod({ periodo: "30d" }, now, tz);
    expect(p.key).toBe("30d");
    expect(now.getTime() - p.start.getTime()).toBe(30 * 24 * 3600_000);
    expect(parsePeriod({ periodo: "1ano" }, now, tz).key).toBe("7d");
  });

  it("período personalizado em dias inteiros no fuso", () => {
    const p = parsePeriod({ de: "2026-11-01", ate: "2026-11-10" }, now, tz);
    expect(p.key).toBe("custom");
    expect(p.start.toISOString()).toBe("2026-11-01T03:00:00.000Z");
    expect(p.end.toISOString()).toBe("2026-11-11T03:00:00.000Z");
  });

  it("recusa período invertido", () => {
    expect(parsePeriod({ de: "2026-11-10", ate: "2026-11-01" }, now, tz).key).toBe("7d");
  });
});
