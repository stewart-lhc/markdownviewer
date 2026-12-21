import type { Metadata } from "next";
import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { PricingWaitlistForm } from "@/components/pricing/pricing-waitlist-form";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";
import type { WaitlistInterest } from "@/lib/waitlist/waitlist-store";

type PricingPageContentProps = {
  locale?: Locale;
  waitlistStatus?: "confirmed" | "invalid";
};

type PricingCopy = {
  badge: string;
  title: string;
  body: string;
  primaryCta: string;
  secondaryCta: string;
  plans: Array<{
    badge?: string;
    cta: string;
    description: string;
    interest?: WaitlistInterest;
    name: string;
    price: string;
    items: string[];
  }>;
  comparison: {
    title: string;
    copy: string;
    columns: [string, string, string, string];
    rows: Array<[string, string, string, string]>;
  };
  notesTitle: string;
  notes: string[];
  confirmedMessage: string;
  invalidMessage: string;
};

const pricingCopy: Record<Locale, PricingCopy> = {
  en: {
    badge: "Pricing",
    title: "Edit, preview and export Markdown for free.",
    body:
      "No sign-up required. Anyone with a public link can read the document. Password protection and automated conversion are planned. Join the waitlist for updates.",
    primaryCta: "Open workspace",
    secondaryCta: "Explore upcoming features",
    plans: [
      {
        cta: "Use for free",
        description: "Use the workspace now, without an account.",
        name: "Free",
        price: "$0",
        items: [
          "Paste, edit, preview, and export Markdown",
          "Open local files, folders, GitHub, Gist, and raw URLs",
          "Convert supported documents to Markdown",
          "Anyone with the link can read a shared copy without a password"
        ]
      },
      {
        badge: "Planned",
        cta: "Join Share Pro waitlist",
        description: "Join the waitlist for more control over who can open your shared documents.",
        interest: "share_pro",
        name: "Share Pro",
        price: "Not yet available",
        items: [
          "Password-protected share links",
          "Expiration dates for temporary documents",
          "Search indexing preferences",
          "Custom URLs and link management"
        ]
      },
      {
        cta: "Join API waitlist",
        description: "Join the waitlist to convert batches of documents to Markdown programmatically.",
        interest: "converter_api",
        name: "Converter API",
        price: "Not yet available",
        items: [
          "Batch conversion queue",
          "Conversion history and ZIP export",
          "API keys and usage limits",
          "Quality reports for converted documents"
        ]
      }
    ],
    comparison: {
      title: "Plan comparison",
      copy: "Free features are available now. Share Pro and the Converter API are planned and may change.",
      columns: ["Capability", "Free (Live)", "Share Pro (Waitlist)", "Converter API (Waitlist)"],
      rows: [
        [
          "Workspace editing, 13 themes & Mermaid/KaTeX",
          "Included",
          "Included",
          "Included via workspace"
        ],
        [
          "Local files, folders & HTML/PDF export",
          "Included (browser-side)",
          "Included (browser-side)",
          "N/A (API focus)"
        ],
        [
          "Document conversion (.docx, .pptx, .xlsx, .pdf, etc.)",
          "One file at a time",
          "Single-file interactive",
          "Batch queue, ZIP export & API keys"
        ],
        [
          "Share link controls",
          "Public links without passwords",
          "Password, expiration & custom slugs",
          "Programmatic link delivery"
        ],
        [
          "Account required",
          "No",
          "Email waitlist verification",
          "Email waitlist verification"
        ]
      ]
    },
    notesTitle: "Before you share or convert",
    notes: [
      "Public sharing uploads a copy to the server. Only share documents intended for anyone with the link.",
      "Local Markdown previews run in your browser. Document conversion uploads the file for processing.",
      "Joining a waitlist records your interest. It does not grant early access or start a paid subscription."
    ],
    confirmedMessage: "Email confirmed. You are on the verified waitlist.",
    invalidMessage: "This confirmation link is invalid or expired."
  },
  "zh-CN": {
    badge: "定价",
    title: "Markdown 编辑、预览和导出免费",
    body:
      "无需注册即可使用。当前分享链接对所有获得链接的人开放。密码保护和自动批量转换尚未上线，可加入候补名单接收通知。",
    primaryCta: "打开工作区",
    secondaryCta: "查看计划中的功能",
    plans: [
      {
        cta: "免费使用",
        description: "立即使用工作区，无需注册账号。",
        name: "Free",
        price: "$0",
        items: [
          "粘贴、编辑、预览和导出 Markdown",
          "打开本地文件、文件夹、GitHub、Gist 和 raw URL",
          "将支持的文档转换为 Markdown",
          "公开链接无需密码，获得链接的人均可阅读"
        ]
      },
      {
        badge: "计划中",
        cta: "加入 Share Pro 候补名单",
        description: "计划增加分享访问控制。加入候补名单，获取开放通知。",
        interest: "share_pro",
        name: "Share Pro",
        price: "尚未开放",
        items: [
          "带密码的分享链接",
          "临时文档过期时间",
          "设置是否允许搜索引擎收录",
          "自定义网址和链接管理"
        ]
      },
      {
        cta: "加入 API 候补名单",
        description: "计划支持通过 API 批量转换文档。加入候补名单，获取开放通知。",
        interest: "converter_api",
        name: "Converter API",
        price: "尚未开放",
        items: [
          "批量转换队列",
          "转换历史和 ZIP 导出",
          "API 密钥和用量限制",
          "转换质量报告"
        ]
      }
    ],
    comparison: {
      title: "方案对比",
      copy: "对比当前已上线的 Free 版本与两个计划中需求方向的 waitlist 候选方案。",
      columns: ["功能维度", "Free（已上线）", "Share Pro（候补）", "Converter API（候补）"],
      rows: [
        [
          "工作区编辑、13 套主题与 Mermaid/KaTeX",
          "包含",
          "包含",
          "配合工作区使用"
        ],
        [
          "本地文件、文件夹读写与 HTML/PDF 导出",
          "包含（浏览器本地）",
          "包含（浏览器本地）",
          "不适用（偏重 API）"
        ],
        [
          "文档转 Markdown（.docx/.pptx/.xlsx/.pdf 等）",
          "每次转换一份文件",
          "单文件交互转换",
          "批量转换队列、ZIP 导出与 API Key"
        ],
        [
          "分享链接控制",
          "公开链接，无密码保护",
          "密码保护、过期时间与自定义网址",
          "面向自动化的交付集成"
        ],
        [
          "是否需要注册",
          "不需要",
          "验证邮箱后加入候补名单",
          "验证邮箱后加入候补名单"
        ]
      ]
    },
    notesTitle: "分享与转换前，请留意",
    notes: [
      "创建公开分享链接会向服务器上传文档副本。请确认内容适合所有获得链接的人阅读。",
      "本地 Markdown 在浏览器中预览。文档转换需要上传文件到服务器处理。",
      "加入候补名单仅用于登记意向。当前无法提前使用计划中的功能，也不会产生订阅费用。"
    ],
    confirmedMessage: "邮箱已确认，你已加入候补名单。",
    invalidMessage: "这个确认链接无效或已过期。"
  }
};

export function buildPricingMetadata(locale: Locale): Metadata {
  const copy = pricingCopy[locale];
  const title = locale === "zh-CN" ? "Markdownviewer 定价与免费功能" : "Markdownviewer Pricing and Free Features";

  return buildPageMetadata({
    title,
    description: copy.body,
    path: "/pricing",
    locale
  });
}

export function PricingPageContent({ locale = defaultLocale, waitlistStatus }: PricingPageContentProps) {
  const copy = pricingCopy[locale];
  const messages = getMessages(locale);
  const isChinese = locale === "zh-CN";

  return (
    <main className="landing pricing-page" id="main-content" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: isChinese ? "Markdownviewer 首页" : "Markdownviewer", path: buildCanonicalUrl("/", locale) },
              { name: messages.landing.nav.pricing, path: localizePath("/pricing", locale) }
            ])
          )
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebSiteJsonLd(locale)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationJsonLd()) }}
      />
      <LandingTopbar currentPath="/pricing" locale={locale} messages={messages.landing.nav} />
      <div className="page-shell pricing-shell">
        <section className="pricing-hero">
          <p className="eyebrow">{copy.badge}</p>
          <h1>{copy.title}</h1>
          <p>{copy.body}</p>
          <div className="pricing-actions">
            <a className="button-primary" href={localizePath("/workspace", locale)}>
              {copy.primaryCta}
            </a>
            <a className="button-secondary" href="#share-pro">
              {copy.secondaryCta}
            </a>
          </div>
          {waitlistStatus ? (
            <p className="pricing-status-message" data-state={waitlistStatus} role="status">
              {waitlistStatus === "confirmed" ? copy.confirmedMessage : copy.invalidMessage}
            </p>
          ) : null}
        </section>

        <section className="pricing-grid" aria-label={isChinese ? "套餐" : "Plans"}>
          {copy.plans.map((plan) => (
            <article
              className="surface-card pricing-card"
              data-featured={plan.name === "Share Pro"}
              id={plan.name === "Share Pro" ? "share-pro" : undefined}
              key={plan.name}
            >
              {plan.badge ? <span className="pricing-card__badge">{plan.badge}</span> : null}
              <h2>{plan.name}</h2>
              <p className="pricing-card__price">{plan.price}</p>
              <p>{plan.description}</p>
              <ul>
                {plan.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {plan.interest ? (
                <PricingWaitlistForm buttonLabel={plan.cta} interest={plan.interest} locale={locale} />
              ) : (
                <a className="button-secondary" href={localizePath("/workspace", locale)}>
                  {plan.cta}
                </a>
              )}
            </article>
          ))}
        </section>

        <section className="pricing-comparison" aria-labelledby="pricing-comparison-title">
          <div className="section-head">
            <h2 className="section-title" id="pricing-comparison-title">
              {copy.comparison.title}
            </h2>
            <p className="section-copy">{copy.comparison.copy}</p>
          </div>
          <div className="pricing-comparison__scroll" tabIndex={0}>
            <table className="pricing-comparison__table">
              <thead>
                <tr>
                  {copy.comparison.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {copy.comparison.rows.map(([capability, freeValue, shareProValue, apiValue]) => (
                  <tr key={capability}>
                    <th scope="row">{capability}</th>
                    <td>{freeValue}</td>
                    <td>{shareProValue}</td>
                    <td>{apiValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pricing-signals">
          <h2>{copy.notesTitle}</h2>
          <ul>
            {copy.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>

        <SiteFooter currentPath="/pricing" locale={locale} messages={messages.landing.footer} />
      </div>
    </main>
  );
}
