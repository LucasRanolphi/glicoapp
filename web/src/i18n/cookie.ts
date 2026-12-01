import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "./config";

/** Grava o idioma escolhido. Só funciona em Server Actions e Route Handlers. */
export async function writeLocaleCookie(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
