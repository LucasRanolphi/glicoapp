"use server";

import { isLocale } from "@/i18n/config";
import { writeLocaleCookie } from "@/i18n/cookie";
import { getUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  await writeLocaleCookie(locale);

  // Logado: guarda também no perfil, para valer em outros aparelhos.
  const userId = await getUserId();
  if (userId) {
    const supabase = await createClient();
    await supabase.from("profiles").update({ idioma: locale }).eq("id", userId);
  }
}
