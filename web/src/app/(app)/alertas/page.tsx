import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PushSetup } from "@/components/PushSetup";
import { requireUserId } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("alerts");
  return { title: t("title") };
}

export default async function AlertsPage() {
  await requireUserId();
  const t = await getTranslations("alerts");
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("intro")}</p>
      </div>

      {vapid ? <PushSetup vapidPublicKey={vapid} /> : <p className="text-muted">{t("notConfigured")}</p>}

      <section aria-labelledby="como" className="flex flex-col gap-2">
        <h2 id="como" className="text-lg font-semibold">
          {t("howTitle")}
        </h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>{t("how1")}</li>
          <li>{t("how2")}</li>
          <li>{t("how3")}</li>
          <li>{t("how4")}</li>
        </ul>
        <Link href="/cuidadores" className="inline-flex min-h-11 w-fit items-center font-bold text-primary underline underline-offset-4">
          {t("prefsLink")}
        </Link>
      </section>

      <p className="rounded-lg border-2 border-ink bg-surface px-4 py-3 text-sm">{t("limitation")}</p>
    </div>
  );
}
