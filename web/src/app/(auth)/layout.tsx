import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";

/** Telas de conta (entrar, cadastrar, senha): sem a navegação do app. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();

  return (
    <div className="flex min-h-screen flex-col px-[max(16px,env(safe-area-inset-left))] pt-[env(safe-area-inset-top)]">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-4 py-4">
        <Logo />
        <LanguageSwitcher />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col py-6">{children}</main>
      <footer className="mx-auto w-full max-w-md pb-8 text-sm text-muted">{t("disclaimer")}</footer>
    </div>
  );
}
