import { getTranslations } from "next-intl/server";

export async function DemoBanner() {
  const t = await getTranslations("demo");
  return (
    <p className="rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 text-sm">
      {t("banner")}
    </p>
  );
}
