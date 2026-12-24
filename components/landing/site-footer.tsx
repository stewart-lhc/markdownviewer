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
    <footer className="site-links">
      {currentPath !== "/" && (
        <details>
          <summary>{isChinese ? "专题工作流" : "Markdown tools"}</summary>
          <nav aria-label={isChinese ? "Markdown 专题工作流" : "Markdown workflow pages"}>
            {seoLandingPages.map((page) => (
              <a href={page.path} key={page.slug}>{page.h1}</a>
            ))}
          </nav>
        </details>
      )}
      <nav aria-label={messages.ariaLabel}>
        {columns.flatMap((column) => column.links).map(({ href, label }) => (
          <a
            href={resolveFooterHref(href, locale, currentPath)}
            key={href}
            rel={href.includes("?") ? "nofollow" : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      <span>{messages.copyright}</span>
      <a href="https://www.tinystartups.com/startup/markdown-viewer" target="_blank" rel="noopener">
        {isChinese ? "首发于 Tiny Startups" : "Launched on Tiny Startups"}
      </a>
    </footer>
  );
}
