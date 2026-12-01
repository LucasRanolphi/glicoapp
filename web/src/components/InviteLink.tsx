"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** Mostra o link do convite com botões para copiar e compartilhar (ex.: WhatsApp). */
export function InviteLink({ url, patientName }: { url: string; patientName: string }) {
  const t = useTranslations("caregivers");
  const [copied, setCopied] = useState(false);
  // Só no navegador (no servidor não existe navigator): evita diferença na hidratação.
  const canShare = useSyncExternalStore(noSubscribe, () => "share" in navigator, () => false);

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">{t("inviteLinkLabel")}</span>
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="min-h-12 w-full rounded-lg border border-field bg-surface px-3 font-num text-sm"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
          className="min-h-11 rounded-lg bg-primary px-4 font-bold text-on-primary hover:bg-primary-hover"
        >
          {t("copy")}
        </button>
        {canShare && (
          <button
            type="button"
            onClick={() => navigator.share({ title: t("shareTitle"), text: t("shareText", { name: patientName }), url })}
            className="min-h-11 rounded-lg border-2 border-primary px-4 font-bold text-primary"
          >
            {t("share")}
          </button>
        )}
        <span role="status" className="text-sm font-bold">
          {copied ? t("copied") : ""}
        </span>
      </div>
    </div>
  );
}
