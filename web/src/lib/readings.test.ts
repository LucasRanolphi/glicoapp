import { describe, expect, it } from "vitest";
import { localInputToDate, toLocalInputValue } from "./datetime";
import { isMealContext, parseGlucoseInput, suggestMealContext } from "./glucose";

describe("data e hora no fuso do usuário", () => {
  it("converte a hora de São Paulo (UTC−3) para UTC", () => {
    expect(localInputToDate("2026-11-30T07:00", "America/Sao_Paulo")?.toISOString()).toBe(
      "2026-11-30T10:00:00.000Z",
    );
  });

  it("respeita o horário de verão de outros fusos", () => {
    expect(localInputToDate("2026-07-01T12:00", "Europe/Lisbon")?.toISOString()).toBe(
      "2026-07-01T11:00:00.000Z",
    );
    expect(localInputToDate("2026-01-15T12:00", "Europe/Lisbon")?.toISOString()).toBe(
      "2026-01-15T12:00:00.000Z",
    );
  });

  it("recusa datas inválidas", () => {
    expect(localInputToDate("2026-02-30T10:00", "America/Sao_Paulo")).toBeNull();
    expect(localInputToDate("2026-11-30T25:00", "America/Sao_Paulo")).toBeNull();
    expect(localInputToDate("30/11/2026 10:00", "America/Sao_Paulo")).toBeNull();
  });

  it("gera o valor do campo e volta ao mesmo instante", () => {
    const instant = new Date("2026-11-30T23:45:00Z");
    const local = toLocalInputValue(instant, "America/Sao_Paulo");
    expect(local).toBe("2026-11-30T20:45");
    expect(localInputToDate(local, "America/Sao_Paulo")?.getTime()).toBe(instant.getTime());
  });
});

describe("momento da medição", () => {
  it("sugere pela hora do dia", () => {
    expect(suggestMealContext(3)).toBe("overnight");
    expect(suggestMealContext(7)).toBe("fasting");
    expect(suggestMealContext(13)).toBe("afterLunch");
    expect(suggestMealContext(22)).toBe("bedtime");
  });

  it("aceita só os momentos conhecidos", () => {
    expect(isMealContext("fasting")).toBe(true);
    expect(isMealContext("lanche")).toBe(false);
  });
});

describe("valor digitado", () => {
  it("lê mg/dL e mmol/L (com vírgula ou ponto)", () => {
    expect(parseGlucoseInput("112", "mg/dL")).toBe(112);
    expect(parseGlucoseInput(" 6,2 ", "mmol/L")).toBe(112);
    expect(parseGlucoseInput("6.2", "mmol/L")).toBe(112);
  });

  it("recusa o que não é número", () => {
    expect(parseGlucoseInput("", "mg/dL")).toBeNull();
    expect(parseGlucoseInput("HI", "mg/dL")).toBeNull();
    expect(parseGlucoseInput("-5", "mg/dL")).toBeNull();
    expect(parseGlucoseInput("1e3", "mg/dL")).toBeNull();
  });
});
