"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { saveReading } from "@/app/actions/readings";
import { FormAlert, SelectField, SubmitButton, TextField, useFocusFirstError } from "@/components/form";
import { MEAL_CONTEXTS, type GlucoseUnit, type MealContext } from "@/lib/glucose";

/** Formulário de registro (e de correção, quando recebe `initial.id`) de uma medição. */
export function ReadingForm({
  unit,
  defaultMeasuredAt,
  maxMeasuredAt,
  suggestedContext,
  initial,
  cancelHref,
}: {
  unit: GlucoseUnit;
  /** "AAAA-MM-DDTHH:MM" no fuso do usuário (agora, ou a data da medição corrigida). */
  defaultMeasuredAt: string;
  maxMeasuredAt: string;
  suggestedContext: MealContext;
  initial?: { id: string; valor: string };
  cancelHref: string;
}) {
  const t = useTranslations();
  const [state, action] = useActionState(saveReading, undefined);
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-6" noValidate>
      <FormAlert errorKey={state?.error} />
      {initial && <input type="hidden" name="id" value={initial.id} />}

      <TextField
        name="valor"
        label={t("readingForm.value", { unit })}
        hint={t("readingForm.valueHint")}
        inputMode={unit === "mmol/L" ? "decimal" : "numeric"}
        autoComplete="off"
        defaultValue={state?.values?.valor ?? initial?.valor}
        errorKey={state?.fieldErrors?.valor}
        large
        required
      />

      <SelectField
        name="momento"
        label={t("reading.context")}
        hint={t("readingForm.contextHint")}
        defaultValue={state?.values?.momento ?? suggestedContext}
        errorKey={state?.fieldErrors?.momento}
        options={MEAL_CONTEXTS.map((c) => ({ value: c, label: t(`context.${c}`) }))}
      />

      <TextField
        name="medidoEm"
        type="datetime-local"
        label={t("readingForm.measuredAt")}
        hint={t("readingForm.measuredAtHint")}
        defaultValue={state?.values?.medidoEm ?? defaultMeasuredAt}
        max={maxMeasuredAt}
        errorKey={state?.fieldErrors?.medidoEm}
        required
      />

      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton>{initial ? t("readingForm.saveChanges") : t("readingForm.save")}</SubmitButton>
        <Link
          href={cancelHref}
          className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4"
        >
          {t("readingForm.cancel")}
        </Link>
      </div>
    </form>
  );
}
