import { describe, expect, it } from "vitest";
import {
  alertFor,
  areTargetsValid,
  classify,
  DEFAULT_TARGETS,
  formatGlucose,
  fromMgdl,
  isPlausible,
  toMgdl,
} from "./glucose";

describe("conversão de unidades", () => {
  it("converte mmol/L para mg/dL arredondando para inteiro", () => {
    expect(toMgdl(5.5, "mmol/L")).toBe(99);
    expect(toMgdl(10, "mmol/L")).toBe(180);
    expect(toMgdl(3.9, "mmol/L")).toBe(70);
  });

  it("mantém mg/dL como inteiro", () => {
    expect(toMgdl(112, "mg/dL")).toBe(112);
    expect(toMgdl(112.6, "mg/dL")).toBe(113);
  });

  it("converte mg/dL para mmol/L com 1 casa decimal", () => {
    expect(fromMgdl(180, "mmol/L")).toBe(10);
    expect(fromMgdl(70, "mmol/L")).toBe(3.9);
    expect(fromMgdl(54, "mmol/L")).toBe(3);
  });

  it("formata conforme o idioma", () => {
    expect(formatGlucose(112, "mmol/L", "pt-BR")).toBe("6,2");
    expect(formatGlucose(112, "mmol/L", "en")).toBe("6.2");
    expect(formatGlucose(112, "mg/dL", "pt-BR")).toBe("112");
  });
});

describe("valores plausíveis", () => {
  it("aceita de 20 a 600 mg/dL", () => {
    expect(isPlausible(20)).toBe(true);
    expect(isPlausible(600)).toBe(true);
    expect(isPlausible(19)).toBe(false);
    expect(isPlausible(601)).toBe(false);
    expect(isPlausible(Number.NaN)).toBe(false);
  });
});

describe("classificação nas faixas padrão", () => {
  it.each([
    [40, "veryLow"],
    [53, "veryLow"],
    [54, "low"],
    [69, "low"],
    [70, "inRange"],
    [180, "inRange"],
    [181, "high"],
    [250, "high"],
    [251, "veryHigh"],
  ] as const)("%i mg/dL → %s", (mgdl, expected) => {
    expect(classify(mgdl)).toBe(expected);
  });

  it("respeita metas personalizadas", () => {
    const gestacional = { veryLowBelow: 54, lowBelow: 63, highAbove: 140, veryHighAbove: 200 };
    expect(classify(150, gestacional)).toBe("high");
    expect(classify(150)).toBe("inRange");
  });
});

describe("validação de metas", () => {
  it("aceita o padrão", () => {
    expect(areTargetsValid(DEFAULT_TARGETS)).toBe(true);
  });

  it("rejeita limites fora de ordem", () => {
    expect(areTargetsValid({ ...DEFAULT_TARGETS, lowBelow: 200 })).toBe(false);
    expect(areTargetsValid({ ...DEFAULT_TARGETS, veryHighAbove: 180 })).toBe(false);
  });
});

describe("alertas", () => {
  it("alerta hipoglicemia abaixo de 70 e hiperglicemia acima de 250", () => {
    expect(alertFor(69)).toBe("hypo");
    expect(alertFor(70)).toBeNull();
    expect(alertFor(250)).toBeNull();
    expect(alertFor(251)).toBe("hyper");
  });
});
