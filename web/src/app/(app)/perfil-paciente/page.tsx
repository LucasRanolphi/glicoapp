import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PatientProfileForm } from "@/components/PatientProfileForm";
import { getCurrentPatient, getProfile } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patientProfile");
  return { title: t("title") };
}

/**
 * Primeiro acesso: diz para quem é o acompanhamento.
 * A edição do perfil chega junto com as Configurações (etapa 4).
 */
export default async function PatientProfilePage() {
  if (await getCurrentPatient()) redirect("/");

  const t = await getTranslations("patientProfile");
  const profile = await getProfile();

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </div>
      <PatientProfileForm selfName={profile?.nome ?? ""} canChooseSelf />
      <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm">{t("inviteHint")}</p>
    </div>
  );
}
