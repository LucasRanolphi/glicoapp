"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signUp } from "@/app/actions/auth";
import { CheckboxField, FormAlert, FormNotice, SubmitButton, TextField, useFocusFirstError } from "@/components/form";
import { PASSWORD_MIN_LENGTH } from "@/lib/forms";

export function SignUpForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState(signUp, undefined);
  const formRef = useFocusFirstError(state);

  if (state?.done) {
    return (
      <FormNotice>
        <p className="font-bold">{t("signUp.checkEmailTitle")}</p>
        <p>{t("signUp.checkEmail", { email: state.values?.email ?? "" })}</p>
      </FormNotice>
    );
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
      <FormAlert errorKey={state?.error} />
      {next && <input type="hidden" name="next" value={next} />}
      <TextField
        name="nome"
        label={t("name")}
        autoComplete="name"
        defaultValue={state?.values?.nome}
        errorKey={state?.fieldErrors?.nome}
        required
      />
      <TextField
        name="email"
        type="email"
        label={t("email")}
        autoComplete="email"
        defaultValue={state?.values?.email}
        errorKey={state?.fieldErrors?.email}
        required
      />
      <TextField
        name="password"
        type="password"
        label={t("password")}
        hint={t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
        autoComplete="new-password"
        errorKey={state?.fieldErrors?.password}
        required
      />
      <CheckboxField
        name="consent"
        label={t("signUp.consent")}
        errorKey={state?.fieldErrors?.consent}
      />
      <SubmitButton>{t("signUp.submit")}</SubmitButton>
    </form>
  );
}
