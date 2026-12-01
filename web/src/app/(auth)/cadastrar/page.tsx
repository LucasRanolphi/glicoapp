import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SignUpForm } from "@/components/auth/SignUpForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.signUp");
  return { title: t("title") };
}

export default async function SignUpPage() {
  const t = await getTranslations("auth");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("signUp.title")}</h1>
        <p className="text-muted">{t("signUp.subtitle")}</p>
      </div>

      <SignUpForm />

      <p>
        {t("signUp.hasAccount")}{" "}
        <Link href="/entrar" className="font-bold text-primary underline underline-offset-4">
          {t("signUp.signIn")}
        </Link>
      </p>
    </div>
  );
}
