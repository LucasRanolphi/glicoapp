"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { createPatient } from "@/app/actions/patient";
import { FormAlert, SelectField, SubmitButton, TextField, useFocusFirstError } from "@/components/form";
import { DIABETES_TYPES } from "@/lib/forms";

export function PatientProfileForm({
  selfName,
  canChooseSelf,
}: {
  /** Nome do usuário, sugerido quando o paciente é ele mesmo. */
  selfName: string;
  /** false quando a conta já tem o perfil "eu mesmo". */
  canChooseSelf: boolean;
}) {
  const t = useTranslations("patientProfile");
  const [state, action] = useActionState(createPatient, undefined);
  const formRef = useFocusFirstError(state);
  const [forWhom, setForWhom] = useState<"eu" | "outro">(
    (state?.values?.paraQuem as "eu" | "outro") ?? (canChooseSelf ? "eu" : "outro"),
  );
  const nameDefault = state?.values?.nome ?? (forWhom === "eu" ? selfName : "");

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-6" noValidate>
      <FormAlert errorKey={state?.error} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold">{t("forWhom")}</legend>
        {(["eu", "outro"] as const).map((option) => (
          <label
            key={option}
            className="flex min-h-12 items-center gap-3 rounded-lg border border-line bg-surface px-4 has-checked:border-2 has-checked:border-primary has-disabled:opacity-60"
          >
            <input
              type="radio"
              name="paraQuem"
              value={option}
              checked={forWhom === option}
              disabled={option === "eu" && !canChooseSelf}
              onChange={() => setForWhom(option)}
              className="size-5 accent-primary"
            />
            <span>
              <span className="block font-bold">{t(`forWhomOptions.${option}`)}</span>
              <span className="block text-sm text-muted">{t(`forWhomHints.${option}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <TextField
        key={forWhom}
        name="nome"
        label={forWhom === "eu" ? t("nameSelf") : t("nameOther")}
        hint={t("nameHint")}
        autoComplete={forWhom === "eu" ? "name" : "off"}
        defaultValue={nameDefault}
        errorKey={state?.fieldErrors?.nome}
        required
      />

      <TextField
        name="nascimento"
        type="date"
        label={t("birthDate")}
        hint={t("optional")}
        defaultValue={state?.values?.nascimento}
        errorKey={state?.fieldErrors?.nascimento}
      />

      <div className="flex flex-col gap-2">
        <SelectField
          name="tipoDiabetes"
          label={t("diabetesType")}
          hint={t("diabetesTypeHint")}
          defaultValue={state?.values?.tipoDiabetes ?? ""}
          errorKey={state?.fieldErrors?.tipoDiabetes}
          options={[
            { value: "", label: t("diabetesTypes.none") },
            ...DIABETES_TYPES.map((type) => ({ value: type, label: t(`diabetesTypes.${type}`) })),
          ]}
        />
        <details className="rounded-lg border border-line bg-surface px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-primary">
            {t("diabetesTypesHelp.title")}
          </summary>
          <dl className="flex flex-col gap-3 pb-2 text-sm">
            {DIABETES_TYPES.map((type) => (
              <div key={type}>
                <dt className="font-bold">{t(`diabetesTypes.${type}`)}</dt>
                <dd className="text-muted">{t(`diabetesTypesHelp.${type}`)}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>

      <SubmitButton>{t("submit")}</SubmitButton>
    </form>
  );
}
