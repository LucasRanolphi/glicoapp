import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { MainNav } from "./MainNav";
import { SignOutButton } from "./SignOutButton";

/**
 * Estrutura responsiva:
 * - celular: cabeçalho no topo e navegação fixa embaixo (ao alcance do polegar);
 * - telas a partir de 768px: barra lateral fixa à esquerda.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();

  return (
    <div className="md:flex md:min-h-screen">
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:gap-8 md:border-r md:border-line md:bg-surface md:px-4 md:py-6">
        <Link href="/" className="px-2" aria-label={t("app.name")}>
          <Logo />
        </Link>
        <MainNav variant="side" />
        <div className="mt-auto flex flex-col gap-2 px-2">
          <LanguageSwitcher />
          <SignOutButton />
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface px-[max(16px,env(safe-area-inset-left))] pt-[env(safe-area-inset-top)] md:hidden">
        <Link href="/" className="py-3" aria-label={t("app.name")}>
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <SignOutButton />
        </div>
      </header>

      <div className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <main className="mx-auto w-full max-w-3xl px-[max(16px,env(safe-area-inset-left))] py-6 md:px-8 md:py-10">
          {children}
        </main>
        <footer className="mx-auto max-w-3xl px-4 pb-8 text-sm text-muted md:px-8">
          {t("disclaimer")}
        </footer>
      </div>

      <MainNav variant="bottom" />
    </div>
  );
}
