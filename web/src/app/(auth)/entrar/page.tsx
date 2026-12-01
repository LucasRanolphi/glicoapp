import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SignInForm } from "@/components/auth/SignInForm";
import { FormAlert, FormNotice } from "@/components/form";
import { safeNextPath } from "@/lib/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.signIn");
  return { title: t("title") };
}

export default async function SignInPage({ searchParams }: PageProps<"/entrar">) {
  const t = await getTranslations("auth");
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeNextPath(params.next) : undefined;
  const linkError = params.erro === "link";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("signIn.title")}</h1>
        <p className="text-muted">{t("signIn.subtitle")}</p>
      </div>

      {!isSupabaseConfigured() && (
        <FormNotice>
          <p>{t("notConfigured")}</p>
        </FormNotice>
      )}
      {linkError && <FormAlert errorKey="invalidLink" />}

      <SignInForm next={next} />

      <p>
        {t("signIn.noAccount")}{" "}
        <Link href={next ? `/cadastrar?next=${encodeURIComponent(next)}` : "/cadastrar"} className="font-bold text-primary underline underline-offset-4">
          {t("signIn.createAccount")}
        </Link>
      </p>
    </div>
  );
}
