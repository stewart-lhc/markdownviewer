import { render } from "@testing-library/react";
import { metadata as featuresHubMetadata } from "@/app/features/page";
import { metadata as rootMetadata } from "@/app/layout";
import HomePage, { metadata as homeMetadata } from "@/app/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { metadata as useCasesHubMetadata } from "@/app/use-cases/page";
import ChineseHomePage, { metadata as chineseHomeMetadata } from "@/app/zh-CN/page";
import { buildChangelogMetadata, ChangelogPageContent } from "@/components/changelog/changelog-page-content";
import { buildPricingMetadata, PricingPageContent } from "@/components/pricing/pricing-page-content";
import { buildSeoLandingMetadata, SeoLandingPageContent } from "@/components/seo/seo-landing-page";
import { SiteInfoPageContent } from "@/components/site-info/site-info-page-content";
import { productUpdates } from "@/lib/product-updates";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import { siteUrl } from "@/lib/seo/metadata";
import { buildSiteInfoMetadata, siteInfoPages } from "@/lib/site-info-pages";

function parseJsonLd(container: HTMLElement) {
  return Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
    (script) => JSON.parse(script.textContent ?? "{}") as Record<string, unknown>
  );
}

describe("seo discovery surfaces", () => {
  it("adds hub pages and every long-tail landing page to sitemap.xml", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain(`${siteUrl}/features`);
    expect(urls).toContain(`${siteUrl}/use-cases`);
    expect(urls).toContain(`${siteUrl}/pricing`);
    expect(urls).toContain(`${siteUrl}/zh-CN/pricing`);
    expect(urls).toContain(`${siteUrl}/changelog`);
    expect(urls).toContain(`${siteUrl}/zh-CN/changelog`);

    for (const page of siteInfoPages) {
      expect(urls).toContain(`${siteUrl}${page.path}`);
      expect(urls).toContain(`${siteUrl}${page.zhPath}`);
    }

    for (const page of seoLandingPages) {
      expect(urls).toContain(`${siteUrl}${page.path}`);
    }

    expect(urls).toContain(`${siteUrl}/features/markdown-editor-online`);
    expect(entries.find((entry) => entry.url === `${siteUrl}/`)?.alternates?.languages?.["x-default"]).toBe(`${siteUrl}/`);
    expect(entries.find((entry) => entry.url === `${siteUrl}/features`)?.images?.length).toBeGreaterThan(0);
    expect(entries.find((entry) => entry.url === `${siteUrl}/use-cases`)?.images?.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.lastModified && new Date(entry.lastModified).toISOString().startsWith(productUpdates[0].date))).toBe(true);
  });

  it("configures robots.txt to disallow API and anonymous share routes", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;

    expect(rules?.userAgent).toBe("*");
    expect(rules?.allow).toBe("/");
    expect(rules?.disallow).toEqual(expect.arrayContaining(["/api/", "/share/", "/zh-CN/share/"]));
    expect(config.sitemap).toBe(`${siteUrl}/sitemap.xml`);
  });

  it("does not leak a root canonical URL from the root layout", () => {
    expect(rootMetadata.metadataBase?.toString()).toBe(`${siteUrl}/`);
    expect(rootMetadata.alternates?.canonical).toBeUndefined();
  });

  it("gives every public route unique metadata, canonical URL, Open Graph, and Twitter cards", () => {
    const routeMetadataEntries = [
      { route: "/", meta: homeMetadata, expectedCanonical: `${siteUrl}/` },
      { route: "/zh-CN", meta: chineseHomeMetadata, expectedCanonical: `${siteUrl}/zh-CN` },
      { route: "/features", meta: featuresHubMetadata, expectedCanonical: `${siteUrl}/features` },
      { route: "/use-cases", meta: useCasesHubMetadata, expectedCanonical: `${siteUrl}/use-cases` },
      { route: "/pricing", meta: buildPricingMetadata("en"), expectedCanonical: `${siteUrl}/pricing` },
      { route: "/zh-CN/pricing", meta: buildPricingMetadata("zh-CN"), expectedCanonical: `${siteUrl}/zh-CN/pricing` },
      { route: "/changelog", meta: buildChangelogMetadata("en"), expectedCanonical: `${siteUrl}/changelog` },
      { route: "/zh-CN/changelog", meta: buildChangelogMetadata("zh-CN"), expectedCanonical: `${siteUrl}/zh-CN/changelog` },
      ...siteInfoPages.flatMap((page) => [
        {
          route: page.path,
          meta: buildSiteInfoMetadata(page.slug, "en"),
          expectedCanonical: `${siteUrl}${page.path}`
        },
        {
          route: page.zhPath,
          meta: buildSiteInfoMetadata(page.slug, "zh-CN"),
          expectedCanonical: `${siteUrl}${page.zhPath}`
        }
      ]),
      ...seoLandingPages.map((page) => ({
        route: page.path,
        meta: buildSeoLandingMetadata(page.slug),
        expectedCanonical: `${siteUrl}${page.path}`
      }))
    ];

    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const entry of routeMetadataEntries) {
      const titleText =
        typeof entry.meta.title === "string"
          ? entry.meta.title
          : entry.meta.title && "absolute" in entry.meta.title
            ? entry.meta.title.absolute
            : "";

      expect(titleText, `missing title for ${entry.route}`).toBeTruthy();
      expect(entry.meta.description, `missing description for ${entry.route}`).toBeTruthy();
      expect(seenTitles.has(titleText), `duplicate title for ${entry.route}: ${titleText}`).toBe(false);
      expect(seenDescriptions.has(entry.meta.description!), `duplicate description for ${entry.route}`).toBe(false);
      seenTitles.add(titleText);
      seenDescriptions.add(entry.meta.description!);

      expect(entry.meta.alternates?.canonical).toBe(entry.expectedCanonical);
      if (entry.route !== "/") {
        expect(entry.meta.alternates?.canonical).not.toBe(siteUrl);
        expect(entry.meta.alternates?.canonical).not.toBe(`${siteUrl}/`);
      }

      expect(entry.meta.openGraph).toMatchObject({
        url: entry.expectedCanonical,
        siteName: "markdownviewer.run",
        type: "website",
        images: [`${siteUrl}/opengraph-image`]
      });
      expect(entry.meta.twitter).toMatchObject({
        card: "summary_large_image",
        images: [`${siteUrl}/opengraph-image`]
      });
    }
  });

  it("emits valid JSON-LD schemas on pricing, changelog, site info, and SEO landing pages", () => {
    const pricing = render(<PricingPageContent />);
    const pricingTypes = parseJsonLd(pricing.container).map((entry) => entry["@type"]);
    expect(pricingTypes).toEqual(expect.arrayContaining(["BreadcrumbList", "WebSite", "Organization"]));
    pricing.unmount();

    const changelog = render(<ChangelogPageContent locale="zh-CN" />);
    const changelogJsonLd = parseJsonLd(changelog.container);
    expect(changelogJsonLd.map((entry) => entry["@type"])).toEqual(
      expect.arrayContaining(["BreadcrumbList", "WebSite", "Organization"])
    );
    expect(changelogJsonLd.find((entry) => entry["@type"] === "WebSite")?.inLanguage).toBe("zh-CN");
    changelog.unmount();

    for (const page of siteInfoPages) {
      const view = render(<SiteInfoPageContent slug={page.slug} />);
      expect(parseJsonLd(view.container).map((entry) => entry["@type"])).toEqual(
        expect.arrayContaining(["BreadcrumbList", "WebSite", "Organization"])
      );
      view.unmount();
    }

    for (const page of seoLandingPages) {
      const view = render(<SeoLandingPageContent slug={page.slug} />);
      expect(parseJsonLd(view.container).map((entry) => entry["@type"])).toEqual(
        expect.arrayContaining(["FAQPage", "BreadcrumbList", "WebSite", "Organization"])
      );
      view.unmount();
    }
  });

  it("links every long-tail landing page from both English and Chinese homepages", () => {
    for (const home of [<HomePage key="en" />, <ChineseHomePage key="zh" />]) {
      const view = render(home);
      for (const page of seoLandingPages) {
        const section = page.path.split("/")[1];
        const link = view.container.querySelector(`#${section} h3 a[href="${page.path}"]`);
        expect(link).toBeVisible();
        expect(link).toHaveAccessibleName(/\S/);
        expect(link?.closest("details")).toBeNull();
        expect(link).not.toHaveAttribute("rel", "nofollow");
      }
      view.unmount();
    }
  });
});
