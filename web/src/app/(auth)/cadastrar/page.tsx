import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { safeNextPath } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.signUp");
  return { title: t("title") };
}

export default async function SignUpPage({ searchParams }: PageProps<"/cadastrar">) {
  const t = await getTranslations("auth");
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? safeNextPath(next) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("signUp.title")}</h1>
        <p className="text-muted">{t("signUp.subtitle")}</p>
      </div>

      <SignUpForm next={nextPath} />

      <p>
        {t("signUp.hasAccount")}{" "}
        <Link href={nextPath ? `/entrar?next=${encodeURIComponent(nextPath)}` : "/entrar"} className="font-bold text-primary underline underline-offset-4">
          {t("signUp.signIn")}
        </Link>
      </p>
    </div>
  );
}
