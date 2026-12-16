"use client";

import { useEffect, useRef } from "react";
import { Check, Clipboard, X } from "lucide-react";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import type { ShareCopyState, ShareProIntent } from "@/lib/workspace/workspace-tabs";

export type ShareLinkDialogProps = {
  closeShortcutTitle: string;
  locale: Locale;
  onClose: () => void;
  onCopy: () => void;
  onProIntent: (intent: ShareProIntent) => void;
  shareCopyState: ShareCopyState;
  shareUrl: string;
};

export function ShareLinkDialog({
  closeShortcutTitle,
  locale,
  onClose,
  onCopy,
  onProIntent,
  shareCopyState,
  shareUrl
}: ShareLinkDialogProps) {
  const copyButtonRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    copyButtonRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const shareCopyButtonLabel =
    shareCopyState === "copied"
      ? locale === "zh-CN"
        ? "已复制"
        : "Copied"
      : shareCopyState === "failed"
        ? locale === "zh-CN"
          ? "复制失败"
          : "Copy failed"
        : locale === "zh-CN"
          ? "复制链接"
          : "Copy link";

  const pricingPath = localizePath("/pricing", locale);
  const shareProIntents: Array<{ intent: ShareProIntent; label: string }> = [
    {
      intent: "password",
      label: locale === "zh-CN" ? "添加密码" : "Add password"
    },
    {
      intent: "expiration",
      label: locale === "zh-CN" ? "设置过期时间" : "Set expiration"
    },
    {
      intent: "noindex",
      label: locale === "zh-CN" ? "阻止搜索索引" : "Block search indexing"
    },
    {
      intent: "custom_slug",
      label: locale === "zh-CN" ? "自定义链接" : "Custom slug"
    }
  ];

  return (
    <>
      <button
        aria-label={locale === "zh-CN" ? "关闭分享链接" : "Close share link"}
        className="workspace-popup-backdrop workspace-share-backdrop"
        onClick={onClose}
        title={closeShortcutTitle}
        type="button"
      />
      <div
        aria-label={locale === "zh-CN" ? "分享链接" : "Share link"}
        aria-modal="true"
        className="workspace-share-link"
        role="dialog"
      >
        <div className="workspace-share-link__header">
          <span>{locale === "zh-CN" ? "分享链接已生成" : "Share link ready"}</span>
          <button
            aria-label={locale === "zh-CN" ? "关闭分享链接" : "Close share link"}
            className="workspace-share-link__close"
            onClick={onClose}
            title={closeShortcutTitle}
            type="button"
          >
            <X aria-hidden="true" size={18} strokeWidth={2} />
          </button>
        </div>
        <a
          aria-label={locale === "zh-CN" ? "打开生成的分享链接" : "Open generated share link"}
          href={shareUrl}
          rel="noreferrer"
          target="_blank"
        >
          {shareUrl}
        </a>
        <button
          aria-live="polite"
          className="toolbar-button workspace-share-link__copy"
          data-copy-state={shareCopyState}
          onClick={onCopy}
          ref={copyButtonRef}
          type="button"
        >
          {shareCopyState === "copied" ? (
            <Check aria-hidden="true" size={17} strokeWidth={2.4} />
          ) : (
            <Clipboard aria-hidden="true" size={17} strokeWidth={2} />
          )}
          <span>{shareCopyButtonLabel}</span>
        </button>
        <div className="workspace-share-link__pro" aria-label={locale === "zh-CN" ? "Share Pro 功能" : "Share Pro features"}>
          <div>
            <span>{locale === "zh-CN" ? "Share Pro 探针" : "Share Pro signals"}</span>
            <p>
              {locale === "zh-CN"
                ? "公开分享继续免费。点击这些受控分享能力可以告诉我们你需要什么。"
                : "Public sharing stays free. Tap a controlled sharing option to signal what you need next."}
            </p>
          </div>
          <div className="workspace-share-link__pro-grid">
            {shareProIntents.map((item) => (
              <a
                className="workspace-share-link__pro-action"
                href={`${pricingPath}?source=share_success&intent=${item.intent}`}
                key={item.intent}
                onClick={() => onProIntent(item.intent)}
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
