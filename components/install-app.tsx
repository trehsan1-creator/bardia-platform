"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export function InstallApp() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", onInstalled);

    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !("standalone" in navigator && (navigator as Navigator & { standalone?: boolean }).standalone);
    const tipTimer = window.setTimeout(() => {
      setShowIosTip(isIos && !isStandalone && !sessionStorage.getItem("bardia-ios-tip-dismissed"));
    }, 0);

    return () => {
      window.clearTimeout(tipTimer);
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || (!installEvent && !showIosTip)) return null;

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  function dismiss() {
    setDismissed(true);
    if (showIosTip) sessionStorage.setItem("bardia-ios-tip-dismissed", "1");
  }

  return (
    <aside className="install-banner" aria-live="polite">
      <span className="brand-mark" style={{ width: 38, height: 38, borderRadius: 11 }}>
        <Image src="/icons/icon-192.png" alt="" width={192} height={192} />
      </span>
      <p>
        بردیا را به صفحه‌ی اصلی اضافه کن
        <small>{showIosTip ? "در Safari از Share و سپس Add to Home Screen استفاده کن." : "یک تجربه‌ی سریع‌تر و همیشه در دسترس."}</small>
      </p>
      {installEvent ? (
        <button className="button button--small" onClick={install} type="button"><Download aria-hidden="true" /> نصب</button>
      ) : null}
      <button className="install-dismiss" onClick={dismiss} type="button" aria-label="بستن"><X size={16} /></button>
    </aside>
  );
}
