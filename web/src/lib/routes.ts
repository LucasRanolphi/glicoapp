/** Telas que só fazem sentido para quem NÃO está logado. */
export const GUEST_ONLY_PATHS = ["/entrar", "/cadastrar", "/recuperar-senha"] as const;

/** Rotas abertas sem login (além das telas acima). */
const PUBLIC_PREFIXES = ["/auth/", "/api/alertas/"] as const;

function matches(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some((p) => matches(pathname, p));
}

export function isPublicPath(pathname: string): boolean {
  return isGuestOnlyPath(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

/**
 * Aceita só caminhos internos para o redirecionamento depois do login.
 * Bloqueia "//site.com" e "/\site.com", que o navegador trataria como outro domínio.
 */
export function safeNextPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
