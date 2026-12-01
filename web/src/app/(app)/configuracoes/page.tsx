import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PatientEditForm, TargetsForm, UnitForm } from "@/components/SettingsForms";
import { formatGlucose } from "@/lib/glucose";
import { getTargets } from "@/lib/readings";
import { getProfile, getUserId, requirePatient } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

export default async function SettingsPage() {
  const patient = await requirePatient();
  const [profile, userId, { targets, alerts }] = await Promise.all([
    getProfile(),
    getUserId(),
    getTargets(patient.id),
  ]);
  const t = await getTranslations("settings");
  const unit = profile?.unidade_preferida ?? "mg/dL";
  const isOwner = patient.profile_id_dono === userId;
  // Valor no formato do campo: ponto decimal, sem separador de milhar.
  const v = (mgdl: number) => formatGlucose(mgdl, unit, "en").replace(",", "");

  return (
    <div className="flex max-w-xl flex-col gap-10">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <nav aria-label={t("moreLabel")}>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {([
            ["/cuidadores", "linkCaregivers"],
            ["/importar", "linkImport"],
            ["/alertas", "linkAlerts"],
          ] as const).map(([href, key]) => (
            <li key={href}>
              <Link href={href} className="flex min-h-14 items-center justify-between gap-3 px-4 font-bold hover:bg-primary-soft">
                <span>
                  <span className="block">{t(key)}</span>
                  <span className="block text-sm font-normal text-muted">{t(`${key}Hint`)}</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="unidade" className="flex flex-col gap-3">
        <h2 id="unidade" className="text-lg font-semibold">
          {t("unitTitle")}
        </h2>
        <UnitForm unit={unit} />
      </section>

      <section aria-labelledby="metas" className="flex flex-col gap-3">
        <h2 id="metas" className="text-lg font-semibold">
          {t("targetsTitle", { name: patient.nome_exibicao })}
        </h2>
        <p className="text-muted">{t("targetsIntro")}</p>
        <TargetsForm
          unit={unit}
          canEdit={isOwner}
          initial={{
            muitoBaixo: v(targets.veryLowBelow),
            baixo: v(targets.lowBelow),
            alto: v(targets.highAbove),
            muitoAlto: v(targets.veryHighAbove),
            alertaAbaixo: v(alerts.below),
            alertaAcima: v(alerts.above),
          }}
        />
      </section>

      <section aria-labelledby="paciente" className="flex flex-col gap-3">
        <h2 id="paciente" className="text-lg font-semibold">
          {t("patientTitle")}
        </h2>
        <PatientEditForm
          canEdit={isOwner}
          initial={{
            nome: patient.nome_exibicao,
            nascimento: patient.data_nascimento ?? "",
            tipoDiabetes: patient.tipo_diabetes ?? "",
          }}
        />
      </section>
    </div>
  );
}
