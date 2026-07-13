"use client";

import { useEffect, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import styles from "./pwa-install-prompt.module.css";
import { getSuccessfulJobCount, trackProductEvent } from "@/lib/analytics/product-events";
import { defaultLocale, type Locale } from "@/lib/i18n/locales";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const dismissedStorageKey = "markdownviewer.pwa.installPrompt.dismissed.v1";

function getLocaleFromPathname(pathname: string): Locale {
  return pathname.startsWith("/zh-CN") ? "zh-CN" : defaultLocale;
}

function isWorkspacePathname(pathname: string) {
  return pathname === "/workspace" || pathname === "/zh-CN/workspace";
}

function isStandaloneDisplay() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 720px)").matches || window.matchMedia("(pointer: coarse)").matches;
}

function isIosDevice() {
  const platform = navigator.platform.toLowerCase();
  const userAgent = navigator.userAgent.toLowerCase();
  const touchMac = platform === "macintel" && navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/.test(userAgent) || touchMac;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [ios, setIos] = useState(false);
  const [locale, setLocale] = useState<Locale>(defaultLocale);
  const [secureContext, setSecureContext] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function dismissed() {
      return window.localStorage.getItem(dismissedStorageKey) === "true";
    }

    function syncVisibility() {
      const pathname = window.location.pathname;
      const shouldShow =
        isMobileViewport() &&
        !isStandaloneDisplay() &&
        !dismissed() &&
        !isWorkspacePathname(pathname) &&
        getSuccessfulJobCount() >= 2;
      setVisible(shouldShow);
      setIos(isIosDevice());
      setLocale(getLocaleFromPathname(pathname));
      setSecureContext(window.isSecureContext !== false);
    }

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      trackProductEvent("pwa_install_prompt_available", {
        locale: getLocaleFromPathname(window.location.pathname)
      });
      syncVisibility();
    }

    function handleInstalled() {
      window.localStorage.setItem(dismissedStorageKey, "true");
      trackProductEvent("pwa_installed", {
        locale: getLocaleFromPathname(window.location.pathname)
      });
      setVisible(false);
      setDeferredPrompt(null);
    }

    const mobileQuery = window.matchMedia("(max-width: 720px)");
    const pointerQuery = window.matchMedia("(pointer: coarse)");

    syncVisibility();
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    mobileQuery.addEventListener("change", syncVisibility);
    pointerQuery.addEventListener("change", syncVisibility);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      mobileQuery.removeEventListener("change", syncVisibility);
      pointerQuery.removeEventListener("change", syncVisibility);
    };
  }, []);

  function dismissPrompt() {
    window.localStorage.setItem(dismissedStorageKey, "true");
    trackProductEvent("pwa_install_prompt_dismissed", { locale });
    setVisible(false);
  }

  async function handleInstallClick() {
    if (!secureContext) {
      trackProductEvent("pwa_install_live_site_opened", { locale });
      window.location.assign("https://markdownviewer.run/");
      return;
    }

    if (!deferredPrompt) {
      trackProductEvent("pwa_install_instructions_opened", { locale });
      setInstructionsOpen(true);
      return;
    }

    trackProductEvent("pwa_install_started", { locale });
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice.catch(() => undefined);
    setDeferredPrompt(null);

    if (choice) {
      trackProductEvent("pwa_install_choice", {
        locale,
        outcome: choice.outcome,
        platform: choice.platform
      });
    }

    if (!choice || choice.outcome === "accepted" || choice.outcome === "dismissed") {
      window.localStorage.setItem(dismissedStorageKey, "true");
      setVisible(false);
    }
  }

  if (!visible) {
    return null;
  }

  const isChinese = locale === "zh-CN";
  const title = isChinese ? "安装 Markdownviewer" : "Install Markdownviewer";
  const readyCopy = isChinese
    ? "添加到主屏幕后，可以像应用一样全屏打开工作区。"
    : "Add the workspace to your home screen and open it like a full-screen app.";
  const iosCopy = isChinese
    ? "在 iPhone 或 iPad 上，请用 Safari 打开本站，点击分享按钮，然后选择“添加到主屏幕”。"
    : "On iPhone or iPad, open this site in Safari, tap Share, then choose Add to Home Screen.";
  const manualCopy = isChinese
    ? "如果浏览器没有弹出安装窗口，请打开浏览器菜单，选择“安装应用”或“添加到主屏幕”。"
    : "If your browser does not show an install dialog, open the browser menu and choose Install app or Add to Home Screen.";
  const insecureCopy = isChinese
    ? "本地 LAN 测试地址不能触发 PWA 安装。请在手机上打开正式 HTTPS 站点安装。"
    : "Local LAN test URLs cannot trigger PWA install. Open the live HTTPS site on your phone to install it.";
  const body = !secureContext ? insecureCopy : deferredPrompt ? readyCopy : ios ? iosCopy : manualCopy;
  const actionLabel = !secureContext
    ? isChinese
      ? "打开正式站"
      : "Open live site"
    : deferredPrompt
    ? isChinese
      ? "安装"
      : "Install"
    : instructionsOpen
      ? isChinese
        ? "知道了"
        : "Got it"
      : isChinese
        ? "查看步骤"
        : "How to install";

  return (
    <aside
      aria-label={title}
      className={styles.prompt}
      data-instructions-open={instructionsOpen}
      role="complementary"
    >
      <div className={styles.icon} aria-hidden="true">
        {ios || instructionsOpen ? <Share2 size={18} strokeWidth={2.2} /> : <Download size={18} strokeWidth={2.2} />}
      </div>
      <div className={styles.copy}>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
      <button
        className={styles.action}
        onClick={instructionsOpen && !deferredPrompt ? dismissPrompt : handleInstallClick}
        type="button"
      >
        {actionLabel}
      </button>
      <button
        aria-label={isChinese ? "关闭安装提示" : "Dismiss install prompt"}
        className={styles.dismiss}
        onClick={dismissPrompt}
        type="button"
      >
        <X aria-hidden="true" size={16} strokeWidth={2.2} />
      </button>
    </aside>
  );
}
