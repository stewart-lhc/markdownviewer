import type { Metadata } from "next";
import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { getProductUpdateText, productUpdates } from "@/lib/product-updates";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";

export function buildChangelogMetadata(locale: Locale): Metadata {
  const title = locale === "zh-CN" ? "Markdownviewer 更新日志" : "Markdownviewer Changelog";
  const description =
    locale === "zh-CN"
      ? "按部署日期与版本号记录 Markdownviewer 已上线的功能、体验改进、问题修复和测试范围，便于用户核对当前生产版本、最近变化、验证方式与后续产品方向；每个版本条目都对应实际发布批次，方便确认某项能力何时进入线上环境，也能查看对应修复和测试记录。"
      : "Review shipped Markdownviewer features, UX improvements, fixes, and test coverage by date, and confirm what is live in the current production release.";

  return buildPageMetadata({
    title,
    description,
    path: "/changelog",
    locale
  });
}

export type ChangelogPageContentProps = {
  locale?: Locale;
};

export function ChangelogPageContent({ locale = defaultLocale }: ChangelogPageContentProps) {
  const t = getMessages(locale);
  const isChinese = locale === "zh-CN";

  return (
    <main className="landing changelog-page" id="main-content" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: isChinese ? "Markdownviewer 首页" : "Markdownviewer", path: buildCanonicalUrl("/", locale) },
              { name: isChinese ? "更新日志" : "Changelog", path: localizePath("/changelog", locale) }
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
      <LandingTopbar currentPath="/changelog" locale={locale} messages={t.landing.nav} />
      <div className="page-shell">
        <section className="changelog-hero">
          <p className="eyebrow">{isChinese ? "部署顺序" : "Deploy order"}</p>
          <h1>{isChinese ? "Markdownviewer 更新日志" : "Markdownviewer Changelog"}</h1>
          <p>
            {isChinese
              ? "这里按部署日期记录最近上线的能力。版本号使用日期命名，例如 26.530 表示 2026-05-30 的部署批次。"
              : "Recent feature batches are listed by deployment date. Versions use date-based names, so 26.530 means the 2026-05-30 deploy batch."}
          </p>
        </section>
        <section className="release-list" aria-label={isChinese ? "版本更新" : "Product updates"}>
          {productUpdates.map((update) => {
            const copy = getProductUpdateText(update, locale);

            return (
              <article className="surface-card release-card" key={update.version}>
                <div className="release-card__meta">
                  <span>{update.version}</span>
                  <time dateTime={update.date}>{update.date}</time>
                </div>
                <div className="release-card__body">
                  <h2>{copy.title}</h2>
                  <p>{copy.summary}</p>
                  <ul>
                    {copy.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>

        <SiteFooter currentPath="/changelog" locale={locale} messages={t.landing.footer} />
      </div>
    </main>
  );
}
