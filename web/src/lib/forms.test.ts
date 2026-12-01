import { describe, expect, it } from "vitest";
import { authErrorKey, birthDateError, isDiabetesType, isEmail, nameError } from "./forms";
import { isGuestOnlyPath, isPublicPath, safeNextPath } from "./routes";

describe("validação de formulários", () => {
  it("e-mail", () => {
    expect(isEmail("ana@exemplo.com")).toBe(true);
    expect(isEmail("ana@exemplo")).toBe(false);
    expect(isEmail("ana exemplo.com")).toBe(false);
  });

  it("nome obrigatório de até 80 caracteres", () => {
    expect(nameError("")).toBe("required");
    expect(nameError("a".repeat(81))).toBe("tooLong");
    expect(nameError("Ana")).toBeUndefined();
  });

  it("data de nascimento opcional, real e não futura", () => {
    const today = new Date("2026-11-30T12:00:00Z");
    expect(birthDateError("", today)).toBeUndefined();
    expect(birthDateError("2015-04-10", today)).toBeUndefined();
    expect(birthDateError("2027-01-01", today)).toBe("invalidDate");
    expect(birthDateError("2015-02-30", today)).toBe("invalidDate");
    expect(birthDateError("1899-12-31", today)).toBe("invalidDate");
    expect(birthDateError("10/04/2015", today)).toBe("invalidDate");
  });

  it("tipo de diabetes", () => {
    expect(isDiabetesType("tipo1")).toBe(true);
    expect(isDiabetesType("tipo3")).toBe(false);
  });

  it("erros do Supabase viram chaves de mensagem", () => {
    expect(authErrorKey("invalid_credentials")).toBe("invalidCredentials");
    expect(authErrorKey("over_email_send_rate_limit")).toBe("rateLimit");
    expect(authErrorKey("algo_novo")).toBe("generic");
    expect(authErrorKey(undefined)).toBe("generic");
  });
});

describe("rotas", () => {
  it("só aceita redirecionar para caminhos internos", () => {
    expect(safeNextPath("/historico?x=1")).toBe("/historico?x=1");
    expect(safeNextPath("//malicioso.com")).toBe("/");
    expect(safeNextPath("/\\malicioso.com")).toBe("/");
    expect(safeNextPath("https://malicioso.com")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });

  it("separa telas públicas e de visitante", () => {
    expect(isGuestOnlyPath("/entrar")).toBe(true);
    expect(isGuestOnlyPath("/entrada")).toBe(false);
    expect(isPublicPath("/auth/confirm")).toBe(true);
    expect(isPublicPath("/nova-senha")).toBe(false);
    expect(isPublicPath("/")).toBe(false);
  });
});
