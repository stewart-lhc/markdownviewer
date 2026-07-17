import type { Metadata } from "next";

import {
  CompatibilityAssetLink,
  CompatibilityLabAnalytics
} from "@/components/compatibility/compatibility-lab-analytics";
import { LandingTopbar } from "@/components/landing/topbar";
import { defaultLocale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import {
  markdownRenderingLab,
  type MarkdownRenderingLabAssetKind,
  type MarkdownRenderingLabObservationStatus
} from "@/lib/compatibility/markdown-rendering-lab";

const canonicalUrl = "https://markdownviewer.run/compatibility/markdown-rendering";
const description =
  "Reproduce a versioned Markdown fixture and inspect documented rendering results for Markdownviewer, GitHub Web, and commonmark.js 0.31.2.";

const statusLabels: Record<MarkdownRenderingLabObservationStatus, string> = {
  "extension-unavailable": "Extension unavailable",
  "not-tested": "Not tested",
  "observed-as-expected": "Observed as expected",
  "observed-difference": "Observed difference",
  "outside-renderer-scope": "Outside renderer scope"
};

function getAsset(kind: MarkdownRenderingLabAssetKind) {
  const asset = markdownRenderingLab.assets.find((candidate) => candidate.kind === kind);

  if (!asset) {
    throw new Error(`Missing compatibility lab asset: ${kind}`);
  }

  return asset;
}

function buildDatasetJsonLd() {
  const rawFixture = getAsset("raw_fixture");
  const resultsJson = getAsset("results_json");

  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: markdownRenderingLab.title,
    description,
    url: canonicalUrl,
    version: markdownRenderingLab.labVersion,
    dateModified: markdownRenderingLab.updatedAt,
    license: "https://opensource.org/license/mit",
    creator: {
      "@type": "Organization",
      name: markdownRenderingLab.maintainer,
      url: "https://markdownviewer.run"
    },
    distribution: [
      {
        "@type": "DataDownload",
        contentUrl: `https://markdownviewer.run${rawFixture.href}`,
        encodingFormat: "text/markdown"
      },
      {
        "@type": "DataDownload",
        contentUrl: `https://markdownviewer.run${resultsJson.href}`,
        encodingFormat: "application/json"
      }
    ]
  };
}

function buildBreadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Markdownviewer",
        item: "https://markdownviewer.run/"
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Markdown Rendering Compatibility Lab",
        item: canonicalUrl
      }
    ]
  };
}

export function buildMarkdownCompatibilityLabMetadata(): Metadata {
  const title = "Markdown Rendering Compatibility Lab | Markdownviewer";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalUrl },
    robots: { follow: true, index: true },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: "/compatibility/markdown-rendering/v1/markdownviewer-overview.webp",
          width: 1600,
          height: 1000,
          alt: "Markdownviewer rendering the v1 compatibility fixture"
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/compatibility/markdown-rendering/v1/markdownviewer-overview.webp"]
    }
  };
}

export function MarkdownCompatibilityLab() {
  const messages = getMessages(defaultLocale);
  const workspaceAsset = getAsset("workspace_sample");
  const rawFixtureAsset = getAsset("raw_fixture");

  return (
    <main className="landing compat-lab" id="main-content" lang="en">
      <CompatibilityLabAnalytics />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDatasetJsonLd()) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd()) }}
      />
      <LandingTopbar
        currentPath="/compatibility/markdown-rendering"
        locale={defaultLocale}
        messages={messages.landing.nav}
        showLanguageSwitcher={false}
      />

      <div className="page-shell compat-lab__shell">
        <header className="compat-lab__hero">
          <div className="compat-lab__hero-copy">
            <p className="eyebrow">Versioned compatibility research</p>
            <h1>Markdown rendering, observed and documented.</h1>
            <p className="compat-lab__lede">
              One portable fixture, three named environments, and case-by-case evidence you can reproduce. No score, ranking, or hidden test input.
            </p>
            <div className="compat-lab__actions">
              <CompatibilityAssetLink
                assetKind={workspaceAsset.kind}
                className="button-primary"
                href={workspaceAsset.href}
              >
                Run fixture
              </CompatibilityAssetLink>
              <CompatibilityAssetLink
                assetKind={rawFixtureAsset.kind}
                className="button-secondary"
                download
                href={rawFixtureAsset.href}
              >
                Download raw fixture
              </CompatibilityAssetLink>
            </div>
          </div>

          <dl className="compat-lab__facts" aria-label="Fixture facts">
            <div><dt>Fixture</dt><dd>v{markdownRenderingLab.fixture.version}</dd></div>
            <div><dt>Cases</dt><dd>{markdownRenderingLab.environments[0].results.length}</dd></div>
            <div><dt>License</dt><dd>{markdownRenderingLab.fixture.license}</dd></div>
            <div><dt>Updated</dt><dd>{markdownRenderingLab.updatedAt}</dd></div>
            <div className="compat-lab__hash"><dt>SHA-256</dt><dd><code>{markdownRenderingLab.fixture.sha256}</code></dd></div>
          </dl>
        </header>

        <section className="compat-lab__section" aria-labelledby="compat-lab-method">
          <div className="compat-lab__section-head">
            <p className="eyebrow">Method</p>
            <h2 id="compat-lab-method">Reproduce the lab</h2>
            <p>Use the exact bytes and the named environment. A different host, extension set, or date is a new observation.</p>
          </div>
          <ol className="compat-lab__steps">
            <li><span>01</span><strong>Verify the input</strong><p>Download fixture v{markdownRenderingLab.fixture.version} and compare its SHA-256 before rendering.</p></li>
            <li><span>02</span><strong>Use the named environment</strong><p>Follow the recorded renderer, version, host context, and command instead of substituting an unnamed Markdown implementation.</p></li>
            <li><span>03</span><strong>Inspect every case</strong><p>Compare semantic output case by case and record differences without converting this finite fixture into a compatibility score.</p></li>
          </ol>
        </section>

        <section className="compat-lab__section" aria-labelledby="compat-lab-environments">
          <div className="compat-lab__section-head">
            <p className="eyebrow">Environments</p>
            <h2 id="compat-lab-environments">Named test environments</h2>
            <p>GitHub is a dated human observation of a live hosted renderer; CommonMark output comes from a fixed reference implementation; Markdownviewer is tied to a tested app commit.</p>
          </div>
          <div className="compat-lab__environment-grid">
            {markdownRenderingLab.environments.map((environment) => (
              <article className="surface-card compat-lab__environment" key={environment.id}>
                <div className="compat-lab__environment-meta">
                  <span>{environment.kind.replaceAll("-", " ")}</span>
                  <time dateTime={environment.testedAt}>{environment.testedAt}</time>
                </div>
                <h3>{environment.label}</h3>
                <p className="compat-lab__version">{environment.version}</p>
                <p>{environment.method}</p>
                <a href={environment.evidenceUrl}>Inspect {environment.label} evidence</a>
                {"liveUrl" in environment && environment.liveUrl ? (
                  <a href={environment.liveUrl}>Rerun in {environment.label}</a>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        <section className="compat-lab__section" aria-labelledby="compat-lab-results">
          <div className="compat-lab__section-head">
            <p className="eyebrow">Results</p>
            <h2 id="compat-lab-results">Case-by-case observations</h2>
            <p>States are textual as well as visual. “Extension unavailable” is a scope boundary, not a failed conformance claim.</p>
          </div>
          <div
            aria-label="Scrollable compatibility results"
            className="compat-lab__table-wrap"
            role="region"
            tabIndex={0}
          >
            <table aria-label="Markdown rendering fixture observations" className="compat-lab__table">
              <thead>
                <tr>
                  <th scope="col">Fixture case</th>
                  {markdownRenderingLab.environments.map((environment) => (
                    <th key={environment.id} scope="col">{environment.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {markdownRenderingLab.environments[0].results.map((_, resultIndex) => {
                  const caseId = markdownRenderingLab.environments[0].results[resultIndex].caseId;

                  return (
                    <tr key={caseId}>
                      <th scope="row"><code>{caseId}</code></th>
                      {markdownRenderingLab.environments.map((environment) => {
                        const result = environment.results[resultIndex];

                        return (
                          <td key={environment.id}>
                            <span className="compat-lab__status" data-status={result.status}>
                              {statusLabels[result.status]}
                            </span>
                            <p>{result.summary}</p>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="compat-lab__section compat-lab__differences" aria-labelledby="compat-lab-differences">
          <div className="compat-lab__section-head">
            <p className="eyebrow">Boundaries worth noticing</p>
            <h2 id="compat-lab-differences">Differences are part of the result</h2>
          </div>
          <div className="compat-lab__difference-grid">
            <article><h3>Raw HTML</h3><p>Markdownviewer keeps the probe inert. GitHub and the default commonmark.js HTML renderer interpret or pass through the details element.</p></article>
            <article><h3>Soft breaks</h3><p>Markdownviewer uses a deliberate break extension. GitHub and commonmark.js keep the soft break as normal paragraph whitespace.</p></article>
            <article><h3>Unsafe URLs</h3><p>Markdownviewer and GitHub remove the navigable javascript destination. CommonMark specifies syntax, not host sanitization policy.</p></article>
          </div>
        </section>

        <section className="compat-lab__section" aria-labelledby="compat-lab-evidence">
          <div className="compat-lab__section-head">
            <p className="eyebrow">Portable evidence</p>
            <h2 id="compat-lab-evidence">Evidence you can inspect</h2>
            <p>Inputs, expected behavior, observed results, license, append-only observation record, and screenshot remain independently accessible.</p>
          </div>
          <div className="compat-lab__evidence-grid">
            <figure className="surface-card compat-lab__screenshot">
              <img
                alt="Markdownviewer rendering the v1 compatibility fixture"
                height="1000"
                src="/compatibility/markdown-rendering/v1/markdownviewer-overview.webp"
                width="1600"
              />
              <figcaption>Markdownviewer fixture overview · v{markdownRenderingLab.fixture.version}</figcaption>
            </figure>
            <nav aria-label="Compatibility lab evidence" className="compat-lab__asset-list">
              {markdownRenderingLab.assets.map((asset) => (
                <CompatibilityAssetLink assetKind={asset.kind} href={asset.href} key={asset.kind}>
                  <span>{asset.label}</span>
                  <span aria-hidden="true">↗</span>
                </CompatibilityAssetLink>
              ))}
            </nav>
          </div>
        </section>

        <aside className="compat-lab__disclosure" aria-label="Research disclosure">
          <p>{markdownRenderingLab.disclosure}</p>
          <p>{markdownRenderingLab.disclaimer}</p>
        </aside>
      </div>
    </main>
  );
}
