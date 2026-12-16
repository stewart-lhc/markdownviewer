import { BrandLink } from "@/components/brand/brand-link";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import type { LandingLink, LandingMessages } from "@/lib/i18n/messages";
import { seoLandingPages } from "@/lib/seo/landing-pages";

const englishOnlyPrefixes = ["/features", "/use-cases"] as const;

function isEnglishOnlyPath(path: string) {
  return englishOnlyPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function resolveFooterHref(href: string, locale: Locale, currentPath: string) {
  if (href.startsWith("#")) {
    if (currentPath === "/") {
      return href;
    }

    return `${localizePath("/", locale)}${href}`;
  }

  if (href.startsWith("http") || href.startsWith("mailto:")) {
    return href;
  }

  const [path, query = ""] = href.split("?");
  const targetPath = isEnglishOnlyPath(path) ? path : localizePath(path, locale);
  return query ? `${targetPath}?${query}` : targetPath;
}

type SiteFooterProps = {
  currentPath: string;
  locale?: Locale;
  messages: LandingMessages["footer"];
};

export function SiteFooter({ currentPath, locale = defaultLocale, messages }: SiteFooterProps) {
  const isChinese = locale === "zh-CN";
  const hubLinks: LandingLink[] = [
    { href: "/features", label: isChinese ? "功能总览" : "Features" },
    { href: "/use-cases", label: isChinese ? "使用场景" : "Use cases" }
  ];

  const columns = messages.columns.map((column, index) => {
    if (index !== 0) {
      return column;
    }

    const existingHrefs = new Set(column.links.map((link) => link.href));
    const missingHubLinks = hubLinks.filter((link) => !existingHrefs.has(link.href));

    return {
      ...column,
      links: [...column.links, ...missingHubLinks]
    };
  });

  return (
    <footer className="site-footer">
      <div className="site-footer__brand" id="about">
        <BrandLink className="brand" label="Markdownviewer" title="Markdownviewer" />
        <p>{messages.description}</p>
      </div>
      <nav className="site-footer__nav" aria-label={messages.ariaLabel}>
        {columns.map((column) => (
          <div className="site-footer__column" key={column.title}>
            <h2>{column.title}</h2>
            {column.links.map((link) => {
              const resolvedHref = resolveFooterHref(link.href, locale, currentPath);

              return (
                <a
                  href={resolvedHref}
                  key={link.href}
                  rel={link.href.includes("?") ? "nofollow" : undefined}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
      <nav
        className="site-footer__workflows"
        aria-label={isChinese ? "Markdown 专题工作流" : "Markdown workflow pages"}
      >
        <h2>{isChinese ? "专题工作流" : "Workflow pages"}</h2>
        <div>
          {seoLandingPages.map((page) => (
            <a href={page.path} key={page.slug}>
              {page.h1}
            </a>
          ))}
        </div>
      </nav>
      <div className="site-footer__friends-card">
        <div className="site-footer__friends" aria-label={isChinese ? "友情链接" : "Friendly links"}>
          <h2>{isChinese ? "友情链接" : "Friendly links"}</h2>
          <div className="site-footer__launch-badges">
            <a
              className="site-footer__launch-badge"
              href="https://www.tinystartups.com/startup/markdown-viewer"
              target="_blank"
              rel="noopener"
            >
              <svg aria-hidden="true" focusable="false" width="56" height="56" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="tiny-startups-gradient" x1=".1" y1="0" x2=".9" y2="1">
                    <stop offset="0%" stopColor="#3525E6" />
                    <stop offset="55%" stopColor="#D81FE0" />
                    <stop offset="100%" stopColor="#22B8F0" />
                  </linearGradient>
                </defs>
                <path
                  d="M50 6C52 32 68 48 94 50C68 52 52 68 50 94C48 68 32 52 6 50C32 48 48 32 50 6Z"
                  fill="url(#tiny-startups-gradient)"
                />
              </svg>
              <span className="site-footer__launch-text">
                <span className="site-footer__launch-kicker">Launched on</span>
                <span className="site-footer__launch-name">Tiny Startups</span>
                <span className="site-footer__launch-domain">tinystartups.com</span>
              </span>
            </a>
          </div>
        </div>
      </div>
      <div className="site-footer__bottom">
        <div className="site-footer__bottom-copy">
          <span>{messages.copyright}</span>
          <span>{messages.tagline}</span>
        </div>
      </div>
    </footer>
  );
}
