import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { RequestResetForm } from "@/components/auth/ResetPasswordForms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.reset");
  return { title: t("title") };
}

export default async function ResetPasswordPage() {
  const t = await getTranslations("auth");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("reset.title")}</h1>
        <p className="text-muted">{t("reset.subtitle")}</p>
      </div>

      <RequestResetForm />

      <Link
        href="/entrar"
        className="inline-flex min-h-11 w-fit items-center font-bold text-primary underline underline-offset-4"
      >
        <span aria-hidden="true">←</span> {t("reset.back")}
      </Link>
    </div>
  );
}
