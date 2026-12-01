import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { ImportForm } from "@/components/ImportForm";
import { DEFAULT_TIME_ZONE } from "@/i18n/config";
import { getProfile, requirePatient } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("import");
  return { title: t("title") };
}

interface ImportRow {
  id: string;
  arquivo_nome: string;
  importados: number;
  duplicados: number;
  criado_em: string;
}

export default async function ImportPage() {
  const patient = await requirePatient();
  const profile = await getProfile();
  const t = await getTranslations("import");
  const format = await getFormatter();

  const supabase = await createClient();
  const { data: history } = await supabase
    .from("imports")
    .select("id, arquivo_nome, importados, duplicados, criado_em")
    .eq("patient_id", patient.id)
    .order("criado_em", { ascending: false })
    .limit(10)
    .overrideTypes<ImportRow[], { merge: false }>();

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("intro", { name: patient.nome_exibicao })}</p>
      </div>

      <details className="rounded-lg border border-line bg-surface px-4 py-2">
        <summary className="min-h-11 cursor-pointer content-center font-bold text-primary">{t("howToTitle")}</summary>
        <ol className="flex list-decimal flex-col gap-1 pb-2 pl-5">
          <li>{t("howTo1")}</li>
          <li>{t("howTo2")}</li>
          <li>{t("howTo3")}</li>
        </ol>
      </details>

      <ImportForm timeZone={profile?.fuso_horario ?? DEFAULT_TIME_ZONE} defaultUnit={profile?.unidade_preferida ?? "mg/dL"} />

      {history && history.length > 0 && (
        <section aria-labelledby="anteriores" className="flex flex-col gap-3">
          <h2 id="anteriores" className="text-lg font-semibold">
            {t("historyTitle")}
          </h2>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {history.map((h) => (
              <li key={h.id} className="px-4 py-3">
                <p className="font-bold break-all">{h.arquivo_nome}</p>
                <p className="text-sm text-muted">
                  {format.dateTime(new Date(h.criado_em), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  {" · "}
                  {t("historyLine", { imported: h.importados, duplicates: h.duplicados })}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
