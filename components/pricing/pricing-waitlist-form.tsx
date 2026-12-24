"use client";

import { FormEvent, useEffect, useState } from "react";
import { trackProductEvent } from "@/lib/analytics/product-events";
import type { Locale } from "@/lib/i18n/locales";
import type { WaitlistInterest } from "@/lib/waitlist/waitlist-store";

type PricingWaitlistFormProps = {
  buttonLabel: string;
  interest: WaitlistInterest;
  locale: Locale;
};

type FormState = "idle" | "submitting" | "success" | "error";

export function PricingWaitlistForm({ buttonLabel, interest, locale }: PricingWaitlistFormProps) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [formState, setFormState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");
  const [intent, setIntent] = useState("pricing_card");
  const [source, setSource] = useState("pricing");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setIntent(params.get("intent") || "pricing_card");
    setSource(params.get("source") || "pricing");
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormState("submitting");
    setMessage("");
    trackProductEvent("waitlist_submit_started", { interest, intent, ui_source: source });

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          interest,
          intent,
          locale,
          source,
          website
        })
      });
      const payload = (await response.json().catch(() => null)) as {
        emailSent?: boolean;
        error?: string;
        status?: "pending" | "email_failed" | "verified";
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Failed to join the waitlist.");
      }

      setFormState("success");
      setMessage(
        locale === "zh-CN"
          ? payload?.status === "verified"
            ? "这个邮箱已加入候补名单。"
            : payload?.emailSent
            ? "确认邮件已发送，请点击邮件里的链接完成验证。"
            : "已登记邮箱，请留意后续确认邮件。"
          : payload?.status === "verified"
            ? "This email is already on the verified waitlist."
            : payload?.emailSent
            ? "Confirmation email sent. Click the link in the email to verify your address."
            : "Your request was saved. Check your inbox for a confirmation email later."
      );
      trackProductEvent("waitlist_submit_success", { email_sent: Boolean(payload?.emailSent), interest, intent, ui_source: source });
    } catch (error) {
      setFormState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : locale === "zh-CN"
            ? "加入候补名单失败，请稍后重试。"
            : "Failed to join the waitlist."
      );
      trackProductEvent("waitlist_submit_failed", { interest, intent, ui_source: source });
    }
  }

  return (
    <form className="pricing-waitlist-form" onSubmit={handleSubmit}>
      <label className="pricing-waitlist-form__honeypot" inert>
        <span>Website</span>
        <input
          autoComplete="off"
          name="website"
          onChange={(event) => setWebsite(event.target.value)}
          tabIndex={-1}
          type="text"
          value={website}
        />
      </label>
      <label>
        <span>{locale === "zh-CN" ? "邮箱" : "Email"}</span>
        <input
          autoComplete="email"
          disabled={formState === "submitting" || formState === "success"}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={email}
        />
      </label>
      <button className="button-primary" disabled={formState === "submitting" || formState === "success"} type="submit">
        {formState === "submitting" ? (locale === "zh-CN" ? "提交中..." : "Joining...") : buttonLabel}
      </button>
      {message ? (
        <p className="pricing-waitlist-form__message" data-state={formState} role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
