import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { getMessages } from "@/lib/i18n/messages";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";

const pagePath = "/use-cases";
const pageTitle = "Markdown Viewer Use Cases - README, AI Output, Files & Conversion";
const pageDescription =
  "Explore practical Markdownviewer workflows for previewing README.md files, reading ChatGPT and Claude Markdown output, opening local .md files, and converting DOCX/PDF documents.";

export const metadata = buildPageMetadata({
  title: { absolute: pageTitle },
  description: pageDescription,
  path: pagePath,
  locale: "en",
  hasLocalizedCounterpart: false,
  keywords: [
    "markdown viewer use cases",
    "README viewer online",
    "AI markdown viewer",
    "markdown file viewer online",
    "document to Markdown converter"
  ]
});

export default function UseCasesHubPage() {
  const t = getMessages("en");
  const useCasePages = seoLandingPages.filter((page) => page.path.startsWith("/use-cases/"));

  return (
    <main className="landing use-cases-hub-page" lang="en">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: "Markdownviewer", path: "/" },
              { name: "Use cases", path: pagePath }
            ])
          )
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebSiteJsonLd("en")) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationJsonLd()) }}
      />
      <LandingTopbar
        currentPath={pagePath}
        locale="en"
        messages={t.landing.nav}
        showLanguageSwitcher={false}
      />
      <div className="page-shell" id="main-content">
        <section className="changelog-hero">
          <p className="eyebrow">Markdown workflows</p>
          <h1>Markdown Viewer Use Cases</h1>
          <p>
            Open the right workflow for README verification, AI response review, local Markdown files, or Office and PDF document conversion.
          </p>
          <div className="hero-actions">
            <a className="button-primary" href="/workspace">
              Open workspace
            </a>
            <a className="button-secondary" href="/features">
              Explore features
            </a>
          </div>
        </section>

        <section className="section" aria-labelledby="use-cases-grid-heading">
          <div className="section-head">
            <p className="eyebrow">Workflows</p>
            <h2 className="section-title" id="use-cases-grid-heading">
              Start with your document source
            </h2>
          </div>
          <div className="hub-grid">
            {useCasePages.map((page) => (
              <article className="surface-card hub-card" key={page.slug}>
                <p className="eyebrow">{page.eyebrow}</p>
                <h3>
                  <a href={page.path}>{page.h1}</a>
                </h3>
                <p>{page.summary}</p>
                <a className="button-secondary" href={page.path}>
                  {page.ctaLabel}
                </a>
              </article>
            ))}
          </div>
        </section>

        <SiteFooter currentPath={pagePath} locale="en" messages={t.landing.footer} />
      </div>
    </main>
  );
}
