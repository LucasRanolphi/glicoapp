import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isGuestOnlyPath, isPublicPath } from "@/lib/routes";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";

/**
 * Roda antes de cada página:
 * 1. renova a sessão do Supabase (o token de acesso expira a cada hora);
 * 2. manda para /entrar quem não está logado, e para / quem já está logado
 *    e abre uma tela de visitante.
 * É uma checagem rápida. As páginas confirmam o login de novo no servidor
 * (src/lib/session.ts), como recomenda a documentação do Next.js.
 */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Não colocar código entre a criação do cliente e esta chamada.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!loggedIn && !isPublicPath(pathname)) {
    const url = new URL("/entrar", request.url);
    if (pathname !== "/") url.searchParams.set("next", `${pathname}${search}`);
    return redirectKeepingCookies(url, response);
  }

  if (loggedIn && isGuestOnlyPath(pathname)) {
    return redirectKeepingCookies(new URL("/", request.url), response);
  }

  return response;
}

/** O redirecionamento precisa levar junto os cookies da sessão renovada. */
function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos, ícones, o manifest e o service worker do PWA.
    "/((?!_next/static|_next/image|icons/|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
