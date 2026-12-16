import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { EmailContactButton } from "@/components/site-info/email-contact-button";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";
import {
  getSiteInfoPage,
  githubRepositoryUrl,
  type SiteInfoPageSlug
} from "@/lib/site-info-pages";

type SiteInfoPageContentProps = {
  locale?: Locale;
  slug: SiteInfoPageSlug;
};

export function SiteInfoPageContent({ locale = defaultLocale, slug }: SiteInfoPageContentProps) {
  const page = getSiteInfoPage(slug);
  const copy = page.copy[locale];
  const messages = getMessages(locale);
  const isChinese = locale === "zh-CN";

  return (
    <main className="landing site-info-page" id="main-content" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: isChinese ? "Markdownviewer 首页" : "Markdownviewer", path: buildCanonicalUrl("/", locale) },
              { name: copy.h1, path: localizePath(page.path, locale) }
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
      <LandingTopbar currentPath={page.path} locale={locale} messages={messages.landing.nav} />
      <div className="page-shell site-info-shell">
        <section className="changelog-hero site-info-hero">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1>{copy.h1}</h1>
          <p>{copy.intro}</p>
          <div className="hero-actions">
            <a className="button-primary" href={localizePath("/workspace", locale)}>
              {isChinese ? "打开工作区" : "Open workspace"}
            </a>
            <EmailContactButton locale={locale} />
          </div>
        </section>

        <section className="section section--compact" aria-label={copy.h1}>
          <div className="site-info-grid">
            {copy.sections.map((section) => (
              <article className="surface-card site-info-card" key={section.title}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </article>
            ))}
          </div>
        </section>

        <nav className="site-info-related" aria-label={isChinese ? "站点页面" : "Site pages"}>
          <a href={localizePath("/about", locale)}>{isChinese ? "关于" : "About"}</a>
          <a href={localizePath("/contact", locale)}>{isChinese ? "联系" : "Contact"}</a>
          <a href={localizePath("/privacy", locale)}>{isChinese ? "隐私政策" : "Privacy policy"}</a>
          <a href={localizePath("/terms", locale)}>{isChinese ? "服务条款" : "Terms of service"}</a>
          <a href={githubRepositoryUrl}>GitHub</a>
        </nav>

        <SiteFooter currentPath={page.path} locale={locale} messages={messages.landing.footer} />
      </div>
    </main>
  );
}
