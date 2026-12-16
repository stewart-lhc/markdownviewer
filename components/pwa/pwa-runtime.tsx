"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const PwaInstallPrompt = dynamic(
  () => import("@/components/pwa/pwa-install-prompt").then((module) => module.PwaInstallPrompt),
  {
    loading: () => null,
    ssr: false
  }
);

function scheduleIdleTask(callback: () => void) {
  const requestIdleCallback = window.requestIdleCallback;

  if (typeof requestIdleCallback === "function") {
    const idleId = requestIdleCallback(callback, { timeout: 6000 });
    return () => window.cancelIdleCallback(idleId);
  }

  const timeoutId = globalThis.setTimeout(callback, 6000);
  return () => globalThis.clearTimeout(timeoutId);
}

function canShowInstallPrompt(pathname: string) {
  return pathname.includes("/workspace") || pathname.includes("/share/");
}

export function PwaRuntime() {
  const [installPromptReady, setInstallPromptReady] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setInstallPromptReady(false);

    if (!pathname || !canShowInstallPrompt(pathname)) {
      return;
    }

    return scheduleIdleTask(() => setInstallPromptReady(true));
  }, [pathname]);

  return installPromptReady ? <PwaInstallPrompt /> : null;
}
