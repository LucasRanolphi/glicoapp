"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { writeLocaleCookie } from "@/i18n/cookie";
import {
  authErrorKey,
  field,
  isEmail,
  nameError,
  PASSWORD_MIN_LENGTH,
  type FormState,
} from "@/lib/forms";
import { safeNextPath } from "@/lib/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Endereço do site, usado nos links que o Supabase envia por e-mail. */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signIn(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const email = field(formData, "email");
  const password = formData.get("password");
  const values = { email };

  if (!isSupabaseConfigured()) return { error: "notConfigured", values };
  if (!isEmail(email)) return { fieldErrors: { email: "invalidEmail" }, values };
  if (typeof password !== "string" || password === "") {
    return { fieldErrors: { password: "required" }, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authErrorKey(error.code), values };

  // O idioma salvo no perfil passa a valer neste aparelho.
  const { data: profile } = await supabase
    .from("profiles")
    .select("idioma")
    .eq("id", data.user.id)
    .maybeSingle<{ idioma: string }>();
  if (profile) await writeLocaleCookie(profile.idioma);

  redirect(safeNextPath(formData.get("next")));
}

export async function signUp(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const nome = field(formData, "nome");
  const email = field(formData, "email");
  const password = formData.get("password");
  const consent = formData.get("consent") === "on";
  // Depois de confirmar o e-mail: o convite que trouxe a pessoa, ou o perfil do paciente.
  const next = safeNextPath(formData.get("next"), "/perfil-paciente");
  const values = { nome, email };

  if (!isSupabaseConfigured()) return { error: "notConfigured", values };

  const fieldErrors: Record<string, string> = {};
  const nomeError = nameError(nome);
  if (nomeError) fieldErrors.nome = nomeError;
  if (!isEmail(email)) fieldErrors.email = "invalidEmail";
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    fieldErrors.password = "passwordTooShort";
  }
  if (!consent) fieldErrors.consent = "consentRequired";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: password as string,
    options: {
      // Lidos pelo gatilho handle_new_user (supabase/migrations/0001_inicial.sql).
      data: { nome, idioma: await getLocale(), consentimento: "true" },
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: authErrorKey(error.code), values };

  // Com a confirmação de e-mail desligada no Supabase, a sessão já vem pronta.
  if (data.session) redirect(next);

  // Por segurança, o Supabase responde do mesmo jeito quando o e-mail já
  // existe. Por isso a tela só diz "confira seu e-mail".
  return { done: true, values };
}

export async function requestPasswordReset(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const email = field(formData, "email");
  const values = { email };

  if (!isSupabaseConfigured()) return { error: "notConfigured", values };
  if (!isEmail(email)) return { fieldErrors: { email: "invalidEmail" }, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/nova-senha`,
  });
  // Só o limite de envios aparece. Os outros erros não podem revelar se o e-mail existe.
  if (error && authErrorKey(error.code) === "rateLimit") return { error: "rateLimit", values };

  return { done: true, values };
}

export async function updatePassword(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const password = formData.get("password");
  const confirm = formData.get("confirm");

  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return { fieldErrors: { password: "passwordTooShort" } };
  }
  if (password !== confirm) return { fieldErrors: { confirm: "passwordMismatch" } };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authErrorKey(error.code) };

  redirect("/");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/entrar");
}
