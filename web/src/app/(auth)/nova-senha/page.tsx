import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewPasswordForm } from "@/components/auth/ResetPasswordForms";
import { requireUserId } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.newPassword");
  return { title: t("title") };
}

/** Aberta pelo link de recuperação do e-mail, que já deixa a pessoa logada. */
export default async function NewPasswordPage() {
  await requireUserId();
  const t = await getTranslations("auth.newPassword");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </div>
      <NewPasswordForm />
    </div>
  );
}
