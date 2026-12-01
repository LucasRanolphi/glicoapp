"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { resetTargets, saveTargets, saveUnit, updatePatient } from "@/app/actions/settings";
import { FormAlert, FormNotice, SelectField, SubmitButton, TextField, useFocusFirstError } from "@/components/form";
import { DIABETES_TYPES } from "@/lib/forms";
import type { GlucoseUnit } from "@/lib/glucose";

export function UnitForm({ unit }: { unit: GlucoseUnit }) {
  const t = useTranslations("settings");
  const [state, action] = useActionState(saveUnit, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormAlert errorKey={state?.error} />
      {state?.done && (
        <FormNotice>
          <p>{t("saved")}</p>
        </FormNotice>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold">{t("unitLegend")}</legend>
        {(["mg/dL", "mmol/L"] as const).map((u) => (
          <label
            key={u}
            className="flex min-h-12 items-center gap-3 rounded-lg border border-line bg-surface px-4 has-checked:border-2 has-checked:border-primary"
          >
            <input type="radio" name="unidade" value={u} defaultChecked={unit === u} className="size-5 accent-primary" />
            <span>
              <span className="block font-bold">{u}</span>
              <span className="block text-sm text-muted">{t(u === "mg/dL" ? "unitMgdlHint" : "unitMmolHint")}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div>
        <SubmitButton>{t("save")}</SubmitButton>
      </div>
    </form>
  );
}

/** Metas (faixas) e limites de alerta, na unidade escolhida. */
export function TargetsForm({
  unit,
  initial,
  canEdit,
}: {
  unit: GlucoseUnit;
  /** Valores já formatados na unidade (ex.: "70" ou "3.9"). */
  initial: Record<"muitoBaixo" | "baixo" | "alto" | "muitoAlto" | "alertaAbaixo" | "alertaAcima", string>;
  canEdit: boolean;
}) {
  const t = useTranslations("settings");
  const [state, action] = useActionState(saveTargets, undefined);
  const formRef = useFocusFirstError(state);
  const v = (name: keyof typeof initial) => state?.values?.[name] ?? initial[name];
  const inputMode = unit === "mmol/L" ? "decimal" : "numeric";

  if (!canEdit) return <p className="text-muted">{t("targetsReadOnly")}</p>;

  return (
    <div className="flex flex-col gap-4">
      <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
        <FormAlert errorKey={state?.error} />
        {state?.done && (
          <FormNotice>
            <p>{t("saved")}</p>
          </FormNotice>
        )}
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-bold">{t("rangesLegend", { unit })}</legend>
          {(["muitoBaixo", "baixo", "alto", "muitoAlto"] as const).map((name) => (
            <TextField
              key={name}
              name={name}
              label={t(`targets.${name}`)}
              hint={t(`targetsHints.${name}`)}
              inputMode={inputMode}
              defaultValue={v(name)}
              errorKey={state?.fieldErrors?.[name]}
              required
            />
          ))}
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-bold">{t("alertsLegend", { unit })}</legend>
          {(["alertaAbaixo", "alertaAcima"] as const).map((name) => (
            <TextField
              key={name}
              name={name}
              label={t(`targets.${name}`)}
              hint={t(`targetsHints.${name}`)}
              inputMode={inputMode}
              defaultValue={v(name)}
              errorKey={state?.fieldErrors?.[name]}
              required
            />
          ))}
        </fieldset>
        <div>
          <SubmitButton>{t("save")}</SubmitButton>
        </div>
      </form>
      <form action={resetTargets}>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4"
        >
          {t("resetTargets")}
        </button>
      </form>
    </div>
  );
}

export function PatientEditForm({
  initial,
  canEdit,
}: {
  initial: { nome: string; nascimento: string; tipoDiabetes: string };
  canEdit: boolean;
}) {
  const t = useTranslations("patientProfile");
  const ts = useTranslations("settings");
  const [state, action] = useActionState(updatePatient, undefined);
  const formRef = useFocusFirstError(state);

  if (!canEdit) return <p className="text-muted">{ts("patientReadOnly")}</p>;

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
      <FormAlert errorKey={state?.error} />
      {state?.done && (
        <FormNotice>
          <p>{ts("saved")}</p>
        </FormNotice>
      )}
      <TextField
        name="nome"
        label={t("nameOther")}
        hint={t("nameHint")}
        defaultValue={state?.values?.nome ?? initial.nome}
        errorKey={state?.fieldErrors?.nome}
        required
      />
      <TextField
        name="nascimento"
        type="date"
        label={t("birthDate")}
        hint={t("optional")}
        defaultValue={state?.values?.nascimento ?? initial.nascimento}
        errorKey={state?.fieldErrors?.nascimento}
      />
      <SelectField
        name="tipoDiabetes"
        label={t("diabetesType")}
        hint={t("diabetesTypeHint")}
        defaultValue={state?.values?.tipoDiabetes ?? initial.tipoDiabetes}
        errorKey={state?.fieldErrors?.tipoDiabetes}
        options={[
          { value: "", label: t("diabetesTypes.none") },
          ...DIABETES_TYPES.map((type) => ({ value: type, label: t(`diabetesTypes.${type}`) })),
        ]}
      />
      <div>
        <SubmitButton>{ts("save")}</SubmitButton>
      </div>
    </form>
  );
}
