"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { FormAlert, SubmitButton, TextField, useFocusFirstError } from "@/components/form";

export function SignInForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState(signIn, undefined);
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
      <FormAlert errorKey={state?.error} />
      {next && <input type="hidden" name="next" value={next} />}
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
        autoComplete="current-password"
        errorKey={state?.fieldErrors?.password}
        required
      />
      <Link
        href="/recuperar-senha"
        className="inline-flex min-h-11 w-fit items-center text-primary underline underline-offset-4"
      >
        {t("signIn.forgot")}
      </Link>
      <SubmitButton>{t("signIn.submit")}</SubmitButton>
    </form>
  );
}
