"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/app/actions/push";
import { FormNotice } from "@/components/form";

type Status = "checking" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const BUTTON = "min-h-12 rounded-lg px-5 font-bold";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Liga ou desliga os alertas neste aparelho (notificações do navegador). */
export function PushSetup({ vapidPublicKey }: { vapidPublicKey: string }) {
  const t = useTranslations("alerts");
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    (async () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setStatus(ios && !standalone ? "ios-install" : "unsupported");
      }
      if (Notification.permission === "denied") return setStatus("denied");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      setStatus(sub ? "on" : "off");
    })().catch(() => setStatus("unsupported"));
  }, []);

  function enable() {
    startTransition(async () => {
      setMessage("");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setStatus(permission === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) }));
      const device = `${navigator.platform || ""} ${navigator.userAgent.match(/(Firefox|Edg|Chrome|Safari)\/[\d.]+/)?.[0] ?? ""}`.trim();
      const { ok } = await savePushSubscription(JSON.stringify(sub), device);
      setStatus(ok ? "on" : "off");
      setMessage(ok ? t("enabled") : t("enableFailed"));
    });
  }

  function disable() {
    startTransition(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("off");
      setMessage(t("disabled"));
    });
  }

  function test() {
    startTransition(async () => {
      const { sent } = await sendTestPush();
      setMessage(sent > 0 ? t("testSent") : t("testFailed"));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-lg border border-line bg-surface px-4 py-3">
        <span className="font-bold">{t("statusLabel")} </span>
        {t(`status.${status}`)}
      </p>

      {status === "ios-install" && <p className="text-muted">{t("iosHelp")}</p>}
      {status === "denied" && <p className="text-muted">{t("deniedHelp")}</p>}

      <div className="flex flex-wrap gap-3">
        {status === "off" && (
          <button type="button" onClick={enable} disabled={pending} className={`${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`}>
            {t("enable")}
          </button>
        )}
        {status === "on" && (
          <>
            <button type="button" onClick={test} disabled={pending} className={`${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`}>
              {t("test")}
            </button>
            <button type="button" onClick={disable} disabled={pending} className={`${BUTTON} border-2 border-ink text-ink hover:bg-primary-soft`}>
              {t("disable")}
            </button>
          </>
        )}
      </div>

      {message && (
        <FormNotice>
          <p>{message}</p>
        </FormNotice>
      )}
    </div>
  );
}
