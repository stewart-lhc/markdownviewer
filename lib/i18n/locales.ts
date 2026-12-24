export const defaultLocale = "en";
export const locales = ["en", "zh-CN"] as const;

export type Locale = (typeof locales)[number];

export const localeLabels: Record<Locale, string> = {
  en: "en",
  "zh-CN": "中"
};

export function getLocalePrefix(locale: Locale) {
  return locale === defaultLocale ? "" : `/${locale}`;
}

export function localizePath(path: string, locale: Locale) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const prefix = getLocalePrefix(locale);

  if (normalizedPath === "/" && prefix) {
    return prefix;
  }

  return `${prefix}${normalizedPath}`;
}

export function getAlternateLocale(locale: Locale): Locale {
  return locale === "zh-CN" ? "en" : "zh-CN";
}
