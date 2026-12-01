"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { requestPasswordReset, updatePassword } from "@/app/actions/auth";
import { FormAlert, FormNotice, SubmitButton, TextField, useFocusFirstError } from "@/components/form";
import { PASSWORD_MIN_LENGTH } from "@/lib/forms";

/** Passo 1: pede o e-mail e envia o link de recuperação. */
export function RequestResetForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(requestPasswordReset, undefined);
  const formRef = useFocusFirstError(state);

  if (state?.done) {
    return (
      <FormNotice>
        <p>{t("reset.sent", { email: state.values?.email ?? "" })}</p>
      </FormNotice>
    );
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
      <FormAlert errorKey={state?.error} />
      <TextField
        name="email"
        type="email"
        label={t("email")}
        autoComplete="email"
        defaultValue={state?.values?.email}
        errorKey={state?.fieldErrors?.email}
        required
      />
      <SubmitButton>{t("reset.submit")}</SubmitButton>
    </form>
  );
}

/** Passo 2: depois de abrir o link do e-mail, define a nova senha. */
export function NewPasswordForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(updatePassword, undefined);
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
      <FormAlert errorKey={state?.error} />
      <TextField
        name="password"
        type="password"
        label={t("newPassword.password")}
        hint={t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
        autoComplete="new-password"
        errorKey={state?.fieldErrors?.password}
        required
      />
      <TextField
        name="confirm"
        type="password"
        label={t("newPassword.confirm")}
        autoComplete="new-password"
        errorKey={state?.fieldErrors?.confirm}
        required
      />
      <SubmitButton>{t("newPassword.submit")}</SubmitButton>
    </form>
  );
}
