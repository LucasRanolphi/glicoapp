"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/forms";

/**
 * Depois de um envio com erro, leva o cursor ao primeiro campo inválido.
 * Assim o leitor de tela lê o campo e a mensagem de erro (WCAG 3.3.1).
 * O erro geral (FormAlert) já é anunciado por role="alert".
 */
export function useFocusFirstError(state: FormState | undefined) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state?.fieldErrors) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);
  return formRef;
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-lg border border-field bg-surface px-3 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-ink";

/** Mensagem de erro de um campo. Usa ícone + texto (o vermelho é só das faixas de glicemia). */
function FieldError({ id, errorKey }: { id: string; errorKey?: string }) {
  const t = useTranslations("form.errors");
  if (!errorKey) return null;
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-bold">
      <WarningIcon />
      {t(errorKey)}
    </p>
  );
}

export function TextField({
  name,
  label,
  type = "text",
  autoComplete,
  defaultValue,
  errorKey,
  hint,
  required = false,
  inputMode,
  max,
  large = false,
}: {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "date" | "datetime-local";
  autoComplete?: string;
  defaultValue?: string;
  errorKey?: string;
  hint?: string;
  required?: boolean;
  /** Teclado do celular (ex.: "numeric" abre só números). */
  inputMode?: "numeric" | "decimal";
  max?: string;
  /** Campo com número grande, para o valor da glicemia. */
  large?: boolean;
}) {
  const id = `campo-${name}`;
  const describedBy = [hint && `${id}-dica`, errorKey && `${id}-erro`].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-dica`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required={required}
        inputMode={inputMode}
        max={max}
        aria-invalid={errorKey ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={large ? `${INPUT_CLASS} min-h-16 font-num text-3xl font-semibold tabular-nums` : INPUT_CLASS}
      />
      <FieldError id={`${id}-erro`} errorKey={errorKey} />
    </div>
  );
}

export function SelectField({
  name,
  label,
  options,
  defaultValue,
  errorKey,
  hint,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  errorKey?: string;
  hint?: string;
}) {
  const id = `campo-${name}`;
  const describedBy = [hint && `${id}-dica`, errorKey && `${id}-erro`].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-dica`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        aria-invalid={errorKey ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={INPUT_CLASS}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-erro`} errorKey={errorKey} />
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  errorKey,
  defaultChecked,
  idSuffix,
}: {
  name: string;
  label: React.ReactNode;
  errorKey?: string;
  defaultChecked?: boolean;
  /** Para repetir o mesmo campo na página sem repetir o id. */
  idSuffix?: string;
}) {
  const id = idSuffix ? `campo-${name}-${idSuffix}` : `campo-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex min-h-11 items-start gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          defaultChecked={defaultChecked}
          aria-invalid={errorKey ? true : undefined}
          aria-describedby={errorKey ? `${id}-erro` : undefined}
          className="mt-1 size-5 shrink-0 accent-primary"
        />
        <span>{label}</span>
      </label>
      <FieldError id={`${id}-erro`} errorKey={errorKey} />
    </div>
  );
}

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  const t = useTranslations("form");
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="min-h-12 rounded-lg bg-primary px-5 font-bold text-on-primary hover:bg-primary-hover disabled:opacity-70"
    >
      {pending ? t("sending") : children}
    </button>
  );
}

/** Erro geral do formulário, anunciado pelos leitores de tela. */
export function FormAlert({ errorKey }: { errorKey?: string }) {
  const t = useTranslations("form.errors");
  if (!errorKey) return null;
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-lg border-2 border-ink bg-surface px-4 py-3 font-bold"
    >
      <WarningIcon />
      {t(errorKey)}
    </p>
  );
}

/** Confirmação de sucesso (ex.: "enviamos um e-mail"). */
export function FormNotice({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="rounded-lg border border-primary/30 bg-primary-soft px-4 py-3">
      {children}
    </div>
  );
}

function WarningIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mt-0.5 size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  );
}
