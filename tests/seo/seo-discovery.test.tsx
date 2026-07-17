import { render, screen } from "@testing-library/react";
import HomePage from "@/app/page";
import sitemap from "@/app/sitemap";
import { productUpdates } from "@/lib/product-updates";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import { siteInfoPages } from "@/lib/site-info-pages";

const siteUrl = "https://markdownviewer.run";

describe("seo discovery surfaces", () => {
  it("adds every long-tail landing page to sitemap.xml", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain(`${siteUrl}/pricing`);
    expect(urls).toContain(`${siteUrl}/zh-CN/pricing`);

    for (const page of siteInfoPages) {
      expect(urls).toContain(`${siteUrl}${page.path}`);
      expect(urls).toContain(`${siteUrl}${page.zhPath}`);
    }

    for (const page of seoLandingPages) {
      expect(urls).toContain(`${siteUrl}${page.path}`);
      expect(entries.find(({ url }) => url === `${siteUrl}${page.path}`)?.lastModified).toEqual(
        new Date(`${page.lastModified}T00:00:00.000Z`)
      );
    }

    expect(entries.find(({ url }) => url === siteUrl)?.lastModified?.toISOString()).toContain(
      productUpdates[0].date
    );
  });

  it("links every long-tail landing page from the homepage", () => {
    render(<HomePage />);

    for (const page of seoLandingPages) {
      expect(screen.getAllByRole("link", { name: page.h1 })[0]).toHaveAttribute("href", page.path);
    }
  });
});
