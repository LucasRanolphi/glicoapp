"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { deleteReading } from "@/app/actions/readings";
import { SubmitButton } from "@/components/form";

/** Apagar em dois passos: o app pergunta "tem certeza?" antes. */
export function DeleteReadingButton({ id }: { id: string }) {
  const t = useTranslations("readingForm");
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Move o foco junto com a pergunta, para o teclado e o leitor de tela acompanharem.
  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
    else if (wasConfirming.current) deleteRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  if (!confirming) {
    return (
      <button
        ref={deleteRef}
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-12 w-fit rounded-lg border-2 border-ink px-5 font-bold text-ink hover:bg-primary-soft"
      >
        {t("delete")}
      </button>
    );
  }

  return (
    <form
      action={deleteReading}
      role="group"
      aria-labelledby="confirmar-apagar"
      className="flex flex-col gap-3 rounded-lg border-2 border-ink bg-surface p-4"
    >
      <p id="confirmar-apagar" className="font-bold">
        {t("deleteConfirm")}
      </p>
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{t("deleteYes")}</SubmitButton>
        <button
          ref={cancelRef}
          type="button"
          onClick={() => setConfirming(false)}
          className="min-h-12 rounded-lg px-5 font-bold text-primary underline underline-offset-4"
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
