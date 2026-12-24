import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeroImportActionsView } from "@/components/landing/hero-import-actions-view";
import { InteractiveProductShowcase } from "@/components/landing/product-showcase";
import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { getMessages } from "@/lib/i18n/messages";
import {
  getSeoLandingPage,
  type SeoLandingPage,
  type SeoLandingSlug
} from "@/lib/seo/landing-pages";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";
import {
  featureCardVisuals,
  seoShowcaseBySlug,
  useCaseCardVisuals
} from "@/lib/seo/showcase-data";

function requireSeoLandingPage(slug: SeoLandingSlug) {
  const page = getSeoLandingPage(slug);

  if (!page) {
    throw new Error(`Unknown SEO landing page slug: ${slug}`);
  }

  return page;
}

function isSeoLandingPage(page: SeoLandingPage | undefined): page is SeoLandingPage {
  return Boolean(page);
}

function buildSeoLandingBreadcrumbs(page: SeoLandingPage) {
  const hubCrumb = page.path.startsWith("/features/")
    ? { name: "Features", path: "/features" }
    : { name: "Use cases", path: "/use-cases" };

  return buildBreadcrumbJsonLd([
    { name: "Markdownviewer", path: "/" },
    hubCrumb,
    { name: page.h1, path: page.path }
  ]);
}

export function buildSeoLandingMetadata(slug: SeoLandingSlug): Metadata {
  const page = requireSeoLandingPage(slug);

  return buildPageMetadata({
    title: { absolute: page.title },
    description: page.description,
    path: page.path,
    locale: "en",
    keywords: page.primaryKeywords,
    hasLocalizedCounterpart: false
  });
}

type SeoLandingPageContentProps = {
  slug: SeoLandingSlug;
};

function getFocusedWorkspaceHref(slug: string) {
  switch (slug) {
    case "markdown-math-preview":
      return "/workspace?sample=math&entry=markdown-math-preview";
    case "mermaid-markdown-viewer":
      return "/workspace?sample=mermaid&entry=mermaid-markdown-viewer";
    case "ai-markdown-viewer":
      return "/workspace?intent=ai&entry=ai-markdown-viewer";
    case "document-to-markdown-converter":
      return "/workspace?intent=convert&entry=document-to-markdown-converter";
    default:
      return `/workspace?intent=preview&entry=${slug}`;
  }
}

export function SeoLandingPageContent({ slug }: SeoLandingPageContentProps) {
  const page = getSeoLandingPage(slug);
  const t = getMessages("en");

  if (!page) {
    notFound();
  }

  const relatedPages = page.relatedSlugs.map(getSeoLandingPage).filter(isSeoLandingPage);
  const showcaseItems = seoShowcaseBySlug[slug];

  return (
    <main className="landing seo-landing-page" lang="en">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(page.faq)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildSeoLandingBreadcrumbs(page)) }}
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
        currentPath={page.path}
        locale="en"
        messages={t.landing.nav}
        showLanguageSwitcher={false}
      />
      <div className="page-shell" id="main-content">
        <section className="changelog-hero">
          <p className="eyebrow">{page.eyebrow}</p>
          <h1>{page.h1}</h1>
          <p>{page.intro}</p>
          {page.showDirectImport ? (
            <HeroImportActionsView
              entryPoint={page.slug}
              heroMessages={{
                loadedFile: t.landing.hero.loadedFile("{fileName}"),
                openSample: t.landing.hero.openSample,
                readFileError: t.landing.hero.readFileError,
                sourceUrlLabel: t.landing.hero.sourceUrlLabel,
                uploadLabel: t.landing.hero.uploadLabel
              }}
              importUrlPlaceholder={t.workspace.tabs.importUrlPlaceholder}
              locale="en"
              page={page.slug}
              statusMessages={{
                emptyClipboard: t.workspace.status.emptyClipboard,
                pastePermission: t.workspace.status.pastePermission,
                pasted: t.workspace.status.pasted
              }}
              surface="seo-landing"
              toolbarMessages={{
                file: t.workspace.toolbar.file,
                open: t.workspace.toolbar.open,
                paste: t.workspace.toolbar.paste
              }}
            />
          ) : (
            <div className="hero-actions">
              <a className="button-primary" href={getFocusedWorkspaceHref(page.slug)} rel="nofollow">
                {page.ctaLabel}
              </a>
              <a className="button-secondary" href={`/workspace?sample=starter&entry=${page.slug}`} rel="nofollow">
                Open sample
              </a>
            </div>
          )}
        </section>

        {showcaseItems && showcaseItems.length > 0 ? (
          <section className="seo-showcase-wrap" aria-label={`${page.h1} live screenshots`}>
            <InteractiveProductShowcase
              ariaLabel={`${page.h1} product views`}
              autoAdvanceMs={6000}
              items={showcaseItems}
              layout="stacked"
            />
          </section>
        ) : null}

        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Why use it</p>
              <h2 className="section-title">A focused workflow for {page.h1.toLowerCase()}.</h2>
            </div>
            <p className="section-copy">{page.summary}</p>
          </div>
          <div className="intent-grid">
            {page.benefits.map((benefit) => (
              <article className="surface-card intent-card" key={benefit}>
                <h3>{benefit}</h3>
                <p>Open the workspace, review the rendered Markdown, and keep source edits close to the preview.</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 className="section-title">From Markdown source to readable preview.</h2>
            </div>
          </div>
          <div className="seo-steps-grid">
            {page.workflow.map((step, index) => (
              <article className="seo-step-card" key={step}>
                <span className="seo-step-card__num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{`Step ${index + 1}`}</h3>
                <p>{step}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Details</p>
              <h2 className="section-title">What this page is best for.</h2>
            </div>
          </div>
          <div className="intent-grid">
            {page.sections.map((section) => (
              <article className="surface-card intent-card" key={section.title}>
                <h3>{section.title}</h3>
                <p>{section.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section section--compact" aria-labelledby={`${page.slug}-faq`}>
          <div className="section-head">
            <div>
              <p className="eyebrow">FAQ</p>
              <h2 className="section-title" id={`${page.slug}-faq`}>
                {page.faqHeading ?? `${page.h1} FAQ`}
              </h2>
            </div>
          </div>
          <div className="faq-accordion-list">
            {page.faq.map((item, index) => (
              <details className="faq-accordion" key={item.question} open={index < 2}>
                <summary className="faq-accordion__summary">
                  <span className="faq-accordion__index" aria-hidden="true">
                    {`Q${index + 1}`}
                  </span>
                  <h3>{item.question}</h3>
                </summary>
                <div className="faq-accordion__body">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        <section className="section section--compact">
          <div className="section-head">
            <div>
              <p className="eyebrow">Related Markdown tools</p>
              <h2 className="section-title">More ways to preview Markdown online.</h2>
            </div>
          </div>
          <div className="intent-grid">
            {relatedPages.map((relatedPage) => {
              const visual =
                featureCardVisuals[relatedPage.slug] ?? useCaseCardVisuals[relatedPage.slug];
              return (
                <article className="surface-card intent-card" key={relatedPage.slug}>
                  {visual ? (
                    <div className="related-card-media">
                      <img
                        alt={visual.alt}
                        decoding="async"
                        height={855}
                        loading="lazy"
                        src={visual.image}
                        width={1440}
                      />
                    </div>
                  ) : null}
                  <h3>
                    <a href={relatedPage.path}>{relatedPage.h1}</a>
                  </h3>
                  <p>{relatedPage.summary}</p>
                </article>
              );
            })}
          </div>
        </section>

        <SiteFooter currentPath={page.path} locale="en" messages={t.landing.footer} />
      </div>
    </main>
  );
}
