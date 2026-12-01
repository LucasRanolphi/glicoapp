import type { Metadata } from "next";
import { headers } from "next/headers";
import { getFormatter, getTranslations } from "next-intl/server";
import {
  cancelInvite,
  createInvite,
  removeCaregiver,
  selectPatient,
  updateAlertPrefs,
} from "@/app/actions/caregivers";
import { CheckboxField, FormNotice } from "@/components/form";
import { InviteLink } from "@/components/InviteLink";
import { getProfileNames } from "@/lib/readings";
import { getCurrentPatient, getUserId, listAccessiblePatients, requirePatient } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("caregivers");
  return { title: t("title") };
}

interface LinkRow {
  patient_id: string;
  caregiver_profile_id: string;
  status: "pendente" | "ativo";
  alertas_ativos: boolean;
  alerta_push: boolean;
  alerta_email: boolean;
}

interface InviteRow {
  id: string;
  token: string;
  expira_em: string;
}

const BUTTON =
  "min-h-11 rounded-lg px-4 font-bold";
const PRIMARY = `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`;
const SECONDARY = `${BUTTON} border-2 border-ink text-ink hover:bg-primary-soft`;

export default async function CaregiversPage({ searchParams }: PageProps<"/cuidadores">) {
  await requirePatient();
  const [patient, patients, userId] = await Promise.all([
    getCurrentPatient(),
    listAccessiblePatients(),
    getUserId(),
  ]);
  if (!patient) return null;
  const t = await getTranslations("caregivers");
  const format = await getFormatter();
  const params = await searchParams;
  const isOwner = patient.profile_id_dono === userId;
  const supabase = await createClient();

  // Vínculos visíveis: os do paciente atual (se dono) e os meus como cuidador.
  const { data: links } = await supabase
    .from("caregiver_links")
    .select("patient_id, caregiver_profile_id, status, alertas_ativos, alerta_push, alerta_email")
    .overrideTypes<LinkRow[], { merge: false }>();
  const caregivers = (links ?? []).filter((l) => l.patient_id === patient.id && l.caregiver_profile_id !== userId);
  const myLinks = (links ?? []).filter((l) => l.caregiver_profile_id === userId);

  const { data: invites } = isOwner
    ? await supabase
        .from("caregiver_invites")
        .select("id, token, expira_em")
        .eq("patient_id", patient.id)
        .is("aceito_em", null)
        .gt("expira_em", new Date().toISOString())
        .order("criado_em", { ascending: false })
        .overrideTypes<InviteRow[], { merge: false }>()
    : { data: [] as InviteRow[] };

  const names = await getProfileNames(
    [...new Set(caregivers.map((c) => c.caregiver_profile_id))].sort().join(","),
  );
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  return (
    <div className="flex max-w-xl flex-col gap-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("intro")}</p>
      </div>

      {params.removido && (
        <FormNotice>
          <p>{t("removed")}</p>
        </FormNotice>
      )}
      {params.salvo && (
        <FormNotice>
          <p>{t("prefsSaved")}</p>
        </FormNotice>
      )}

      {/* Troca de paciente (para quem acompanha mais de um) */}
      {patients.length > 1 && (
        <section aria-labelledby="pacientes" className="flex flex-col gap-3">
          <h2 id="pacientes" className="text-lg font-semibold">
            {t("patientsTitle")}
          </h2>
          <ul className="flex flex-col gap-2">
            {patients.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3"
              >
                <span>
                  <span className="block font-bold">{p.nome_exibicao}</span>
                  <span className="block text-sm text-muted">
                    {p.profile_id_dono === userId ? t("youManage") : t("youFollow")}
                  </span>
                </span>
                {p.id === patient.id ? (
                  <span className="text-sm font-bold text-primary">{t("showing")}</span>
                ) : (
                  <form action={selectPatient}>
                    <input type="hidden" name="patientId" value={p.id} />
                    <button type="submit" className={SECONDARY}>
                      {t("show")}
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isOwner && (
        <section aria-labelledby="convidar" className="flex flex-col gap-3">
          <h2 id="convidar" className="text-lg font-semibold">
            {t("inviteTitle", { name: patient.nome_exibicao })}
          </h2>
          <p className="text-muted">{t("inviteHelp")}</p>
          {(invites ?? []).map((inv, i) => (
            <div key={inv.id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
              {i === 0 && params.convite === "novo" && <p className="font-bold">{t("inviteCreated")}</p>}
              <InviteLink url={`${origin}/convite/${inv.token}`} patientName={patient.nome_exibicao} />
              <p className="text-sm text-muted">
                {t("inviteExpires", { date: format.dateTime(new Date(inv.expira_em), { day: "numeric", month: "long" }) })}
              </p>
              <form action={cancelInvite}>
                <input type="hidden" name="inviteId" value={inv.id} />
                <button type="submit" className="min-h-11 font-bold text-primary underline underline-offset-4">
                  {t("cancelInvite")}
                </button>
              </form>
            </div>
          ))}
          <form action={createInvite}>
            <button type="submit" className={PRIMARY}>
              {t("createInvite")}
            </button>
          </form>
        </section>
      )}

      {isOwner && (
        <section aria-labelledby="lista" className="flex flex-col gap-3">
          <h2 id="lista" className="text-lg font-semibold">
            {t("listTitle")}
          </h2>
          {caregivers.length === 0 ? (
            <p className="text-muted">{t("none")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {caregivers.map((c) => (
                <li
                  key={c.caregiver_profile_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3"
                >
                  <span>
                    <span className="block font-bold">{names.get(c.caregiver_profile_id) ?? t("unknown")}</span>
                    <span className="block text-sm text-muted">
                      {c.status === "ativo" ? t("statusActive") : t("statusPending")}
                      {c.status === "ativo" && !c.alertas_ativos && ` · ${t("silenced")}`}
                    </span>
                  </span>
                  <form action={removeCaregiver}>
                    <input type="hidden" name="patientId" value={patient.id} />
                    <input type="hidden" name="caregiverId" value={c.caregiver_profile_id} />
                    <button type="submit" className={SECONDARY}>
                      {t("remove")}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Preferências de quem é cuidador */}
      {myLinks.length > 0 && (
        <section aria-labelledby="meus-alertas" className="flex flex-col gap-4">
          <h2 id="meus-alertas" className="text-lg font-semibold">
            {t("myAlertsTitle")}
          </h2>
          {myLinks.map((l) => {
            const p = patients.find((x) => x.id === l.patient_id);
            return (
              <div key={l.patient_id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
                <p className="font-bold">{p?.nome_exibicao ?? t("unknown")}</p>
                <form action={updateAlertPrefs} className="flex flex-col gap-1">
                  <input type="hidden" name="patientId" value={l.patient_id} />
                  <CheckboxField name="alertasAtivos" idSuffix={l.patient_id} label={t("prefActive")} defaultChecked={l.alertas_ativos} />
                  <CheckboxField name="alertaPush" idSuffix={l.patient_id} label={t("prefPush")} defaultChecked={l.alerta_push} />
                  <CheckboxField name="alertaEmail" idSuffix={l.patient_id} label={t("prefEmail")} defaultChecked={l.alerta_email} />
                  <div className="mt-2">
                    <button type="submit" className={PRIMARY}>
                      {t("savePrefs")}
                    </button>
                  </div>
                </form>
                <form action={removeCaregiver}>
                  <input type="hidden" name="patientId" value={l.patient_id} />
                  <input type="hidden" name="caregiverId" value={userId ?? ""} />
                  <button type="submit" className="min-h-11 font-bold text-primary underline underline-offset-4">
                    {t("leave")}
                  </button>
                </form>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
