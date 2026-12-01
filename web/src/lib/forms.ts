/**
 * Apoio aos formulários com Server Actions.
 * Os erros são chaves de tradução (messages/*.json → "form.errors").
 */
export interface FormState {
  /** Erro geral, mostrado no topo do formulário. */
  error?: string;
  /** Erros por campo (nome do campo → chave do erro). */
  fieldErrors?: Record<string, string>;
  /** Valores enviados, para o formulário não apagar o que foi digitado. */
  values?: Record<string, string>;
  /** Ação concluída (ex.: "enviamos um e-mail"). */
  done?: boolean;
}

export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string) => EMAIL_RE.test(value);

export const PASSWORD_MIN_LENGTH = 8;
export const NAME_MAX_LENGTH = 80;

/** Valida um nome obrigatório de até 80 caracteres. */
export function nameError(value: string): string | undefined {
  if (value === "") return "required";
  if (value.length > NAME_MAX_LENGTH) return "tooLong";
  return undefined;
}

/** Data opcional no formato AAAA-MM-DD, entre 1900 e hoje. */
export function birthDateError(value: string, today: Date = new Date()): string | undefined {
  if (value === "") return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "invalidDate";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "invalidDate";
  if (date > today || date.getUTCFullYear() < 1900) return "invalidDate";
  return undefined;
}

export const DIABETES_TYPES = ["tipo1", "tipo2", "gestacional", "outro"] as const;
export type DiabetesType = (typeof DIABETES_TYPES)[number];

export function isDiabetesType(value: string): value is DiabetesType {
  return (DIABETES_TYPES as readonly string[]).includes(value);
}

/** Traduz os códigos de erro do Supabase Auth para chaves de mensagem. */
export function authErrorKey(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "invalidCredentials";
    case "email_not_confirmed":
      return "emailNotConfirmed";
    case "user_already_exists":
    case "email_exists":
      return "emailExists";
    case "weak_password":
      return "weakPassword";
    case "same_password":
      return "samePassword";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "rateLimit";
    default:
      return "generic";
  }
}
