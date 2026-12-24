import type { Metadata } from "next";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";
import { productUpdates } from "@/lib/product-updates";

export const siteUrl = "https://markdownviewer.run";
export const githubRepositoryUrl = "https://github.com/stewart-lhc/markdownviewer";

function normalizePath(path: string): string {
  const withLeadingSlash = path.startsWith("/") ? path : `/${path}`;
  return withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, "") : withLeadingSlash;
}

export function buildCanonicalUrl(path: string, locale: Locale = "en"): string {
  const normalizedPath = normalizePath(path);

  if (normalizedPath === "/") {
    return locale === "zh-CN" ? `${siteUrl}/zh-CN` : `${siteUrl}/`;
  }

  return `${siteUrl}${localizePath(normalizedPath, locale)}`;
}

export type BuildPageMetadataOptions = {
  title: string | { absolute: string };
  description: string;
  path: string;
  locale: Locale;
  keywords?: readonly string[];
  zhPath?: string;
  noIndex?: boolean;
  robots?: Metadata["robots"];
  hasLocalizedCounterpart?: boolean;
};

function resolveTextTitle(title: string | { absolute: string }): string {
  return typeof title === "string" ? title : title.absolute;
}

export function buildPageMetadata(options: BuildPageMetadataOptions): Metadata {
  const normalizedPath = normalizePath(options.path);
  const canonical =
    options.locale === "zh-CN" && options.zhPath
      ? `${siteUrl}${normalizePath(options.zhPath)}`
      : buildCanonicalUrl(normalizedPath, options.locale);
  const textTitle = resolveTextTitle(options.title);
  const ogImageUrl = `${siteUrl}/opengraph-image`;
  const robots = options.robots ?? (options.noIndex ? { index: false, follow: true } : undefined);

  const alternates: Metadata["alternates"] = {
    canonical,
    ...(options.hasLocalizedCounterpart !== false
      ? {
          languages: {
            en: buildCanonicalUrl(normalizedPath, "en"),
            "zh-CN": options.zhPath
              ? `${siteUrl}${normalizePath(options.zhPath)}`
              : buildCanonicalUrl(normalizedPath, "zh-CN"),
            "x-default": buildCanonicalUrl(normalizedPath, "en")
          }
        }
      : {})
  };

  return {
    title: options.title,
    description: options.description,
    ...(options.keywords?.length ? { keywords: [...options.keywords] } : {}),
    alternates,
    openGraph: {
      title: textTitle,
      description: options.description,
      url: canonical,
      siteName: "markdownviewer.run",
      type: "website",
      locale: options.locale === "zh-CN" ? "zh_CN" : "en_US",
      images: [ogImageUrl]
    },
    twitter: {
      card: "summary_large_image",
      title: textTitle,
      description: options.description,
      images: [ogImageUrl]
    },
    ...(robots ? { robots } : {})
  };
}

export function buildSoftwareJsonLd(locale: Locale, messages: Messages) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: messages.common.siteName,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires JavaScript. Works in modern Chromium, Firefox, and Safari browsers.",
    url: buildCanonicalUrl("/", locale),
    inLanguage: locale,
    softwareVersion: productUpdates[0]?.version,
    dateModified: productUpdates[0]?.date,
    screenshot: `${siteUrl}/feature-screenshots/live-preview.webp`,
    isAccessibleForFree: true,
    license: `${githubRepositoryUrl}/blob/main/LICENSE`,
    description: messages.schema.softwareDescription,
    keywords: messages.schema.softwareKeywords,
    sameAs: [githubRepositoryUrl],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD"
    },
    featureList: messages.schema.featureList
  };
}

export function buildWebSiteJsonLd(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: buildCanonicalUrl("/", locale),
    name: "markdownviewer.run",
    inLanguage: locale
  };
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "markdownviewer.run",
    url: siteUrl,
    sameAs: [githubRepositoryUrl]
  };
}

export function buildFaqJsonLd(items: ReadonlyArray<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };
}

export function buildBreadcrumbJsonLd(items: ReadonlyArray<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path.startsWith("http")
        ? item.path
        : `${siteUrl}${item.path.startsWith("/") ? item.path : `/${item.path}`}`
    }))
  };
}

export function buildItemListJsonLd(
  name: string,
  items: ReadonlyArray<{ name: string; path: string; description?: string; image?: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.path.startsWith("http")
        ? item.path
        : `${siteUrl}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
      ...(item.description ? { description: item.description } : {}),
      ...(item.image
        ? { image: item.image.startsWith("http") ? item.image : `${siteUrl}${item.image}` }
        : {})
    }))
  };
}
