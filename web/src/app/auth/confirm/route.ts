import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNextPath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Destino dos links enviados por e-mail (confirmação de cadastro e
 * recuperação de senha). Troca o código do link por uma sessão e segue
 * para a página indicada em "next".
 *
 * Aceita os dois formatos do Supabase:
 * - ?code=...                       (modelo de e-mail padrão; abrir no mesmo navegador)
 * - ?token_hash=...&type=...        (modelo de e-mail personalizado; funciona em qualquer navegador)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNextPath(params.get("next"));
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  }

  redirect(ok ? next : "/entrar?erro=link");
}
