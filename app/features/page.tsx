import { FeatureGrid } from "@/components/landing/feature-grid";
import {
  InteractiveProductShowcase,
  ThemeComparisonSlider
} from "@/components/landing/product-showcase";
import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { getMessages } from "@/lib/i18n/messages";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";
import {
  featureCardVisuals,
  featureStudioItems,
  themeSwatchItems
} from "@/lib/seo/showcase-data";

const pagePath = "/features";
const pageTitle = "Markdown Viewer Features - GFM, Mermaid, Math & Conversion";
const pageDescription =
  "Explore Markdownviewer capabilities: live split preview, local folder workspace, PWA file opening, persistent tabs, document-to-Markdown conversion, Mermaid diagrams, KaTeX math, and sharing.";

export const metadata = buildPageMetadata({
  title: { absolute: pageTitle },
  description: pageDescription,
  path: pagePath,
  locale: "en",
  hasLocalizedCounterpart: false,
  keywords: [
    "markdown viewer features",
    "GitHub Flavored Markdown viewer",
    "Mermaid markdown viewer",
    "KaTeX markdown preview",
    "document to Markdown converter"
  ]
});

export default function FeaturesHubPage() {
  const t = getMessages("en");
  const featurePages = seoLandingPages.filter((page) => page.path.startsWith("/features/"));

  return (
    <main className="landing features-hub-page" lang="en">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: "Markdownviewer", path: "/" },
              { name: "Features", path: pagePath }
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildItemListJsonLd(
              "Markdown Viewer Features",
              featurePages.map((page) => ({
                name: page.h1,
                path: page.path,
                description: page.description,
                image: featureCardVisuals[page.slug]?.image
              }))
            )
          )
        }}
      />
      <LandingTopbar
        currentPath={pagePath}
        locale="en"
        messages={t.landing.nav}
        showLanguageSwitcher={false}
      />
      <div className="page-shell" id="main-content">
        <section className="changelog-hero">
          <p className="eyebrow">{t.landing.features.eyebrow}</p>
          <h1>Markdown Viewer Features</h1>
          <p>{t.landing.features.copy}</p>
          <div className="hero-actions">
            <a className="button-primary" href="/workspace">
              Open workspace
            </a>
            <a className="button-secondary" href="/use-cases">
              Browse use cases
            </a>
          </div>
        </section>

        <section className="showcase-section" aria-label="Interactive feature tour">
          <InteractiveProductShowcase
            ariaLabel="Product feature tour"
            autoAdvanceMs={5500}
            heading={{
              eyebrow: "Interactive walkthrough",
              title: "See every capability in the real workspace.",
              description: "Switch tabs or click any screenshot to inspect full-resolution typography, diagrams, math, and reader chrome."
            }}
            items={featureStudioItems}
            layout="split"
          />
        </section>

        <section className="showcase-section" aria-labelledby="themes-showcase-heading">
          <div className="showcase-intro">
            <div>
              <p className="eyebrow">13 reading themes</p>
              <h2 id="themes-showcase-heading">Tuned for daylight clarity and night focus.</h2>
              <p>Preview the exact same document across real workspace themes, or scrub directly between Paper (light) and Night (dark).</p>
            </div>
          </div>
          <div className="comparison-grid">
            <InteractiveProductShowcase
              ariaLabel="Reading theme preview"
              autoAdvanceMs={0}
              items={themeSwatchItems}
              layout="stacked"
              variant="swatches"
            />
            <ThemeComparisonSlider
              darkAlt="Markdownviewer Workspace split view in Night dark theme"
              darkImage="/showcase/split-dark.webp"
              darkLabel="Night · Dark"
              lightAlt="Markdownviewer Workspace split view in Paper light theme"
              lightImage="/showcase/split-light.webp"
              lightLabel="Paper · Daylight"
              title="Paper vs. Night — live split view"
            />
          </div>
        </section>

        <section className="section" aria-labelledby="feature-overview-heading">
          <div className="section-head">
            <p className="eyebrow">Workspace & rendering</p>
            <h2 className="section-title" id="feature-overview-heading">
              {t.landing.features.title}
            </h2>
          </div>
          <FeatureGrid features={t.landing.features.items} />
        </section>

        <section className="section section--compact" aria-labelledby="feature-deep-dives-heading">
          <div className="section-head">
            <p className="eyebrow">Deep-dive guides</p>
            <h2 className="section-title" id="feature-deep-dives-heading">
              Technical Markdown formats in detail
            </h2>
          </div>
          <div className="hub-grid hub-grid--visual">
            {featurePages.map((page) => {
              const visual = featureCardVisuals[page.slug];
              return (
                <article className="surface-card hub-card hub-card--visual" key={page.slug}>
                  {visual ? (
                    <div className="hub-card__media">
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
                  <div className="hub-card__body">
                    <p className="eyebrow">{page.eyebrow}</p>
                    <h3>
                      <a href={page.path}>{page.h1}</a>
                    </h3>
                    <p>{page.summary}</p>
                    <a className="button-secondary" href={page.path}>
                      {page.ctaLabel}
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <SiteFooter currentPath={pagePath} locale="en" messages={t.landing.footer} />
      </div>
    </main>
  );
}
