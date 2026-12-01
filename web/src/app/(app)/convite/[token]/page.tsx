import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { acceptInvite } from "@/app/actions/caregivers";
import { FormAlert } from "@/components/form";
import { requireUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("invite");
  return { title: t("title") };
}

/** Quem recebeu o link vê de quem é o convite e decide se aceita. */
export default async function InvitePage({ params, searchParams }: PageProps<"/convite/[token]">) {
  await requireUserId();
  const { token } = await params;
  const { erro } = await searchParams;
  const t = await getTranslations("invite");
  const format = await getFormatter();

  const supabase = await createClient();
  type InviteInfo = { patient_name: string; inviter_name: string; expires_at: string };
  const { data } = /^[0-9a-f-]{36}$/i.test(token)
    ? await supabase.rpc("invite_info", { p_token: token })
    : { data: null };
  const info = (data as InviteInfo[] | null)?.[0];

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      {erro === "dono" && <FormAlert errorKey="inviteOwner" />}
      {!info ? (
        <>
          <FormAlert errorKey="inviteInvalid" />
          <Link href="/" className="inline-flex min-h-11 w-fit items-center font-bold text-primary underline underline-offset-4">
            {t("goHome")}
          </Link>
        </>
      ) : (
        <>
          <p className="text-lg">{t("text", { inviter: info.inviter_name, patient: info.patient_name })}</p>
          <p className="text-muted">{t("whatItMeans", { patient: info.patient_name })}</p>
          <p className="text-sm text-muted">
            {t("expires", { date: format.dateTime(new Date(info.expires_at), { day: "numeric", month: "long" }) })}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <form action={acceptInvite}>
              <input type="hidden" name="token" value={token} />
              <button
                type="submit"
                className="min-h-12 rounded-lg bg-primary px-5 font-bold text-on-primary hover:bg-primary-hover"
              >
                {t("accept")}
              </button>
            </form>
            <Link href="/" className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
              {t("decline")}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
