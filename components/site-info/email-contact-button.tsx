"use client";

import type { Locale } from "@/lib/i18n/locales";

type EmailContactButtonProps = {
  locale: Locale;
};

export function EmailContactButton({ locale }: EmailContactButtonProps) {
  return (
    <button
      className="button-secondary"
      onClick={() => {
        const address = ["listewart751", "gmail.com"].join("@");
        window.location.assign(`mailto:${address}`);
      }}
      type="button"
    >
      {locale === "zh-CN" ? "发送邮件" : "Email contact"}
    </button>
  );
}
