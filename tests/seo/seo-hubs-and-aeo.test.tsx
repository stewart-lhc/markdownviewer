import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import { NextRequest } from "next/server";
import FeaturesHubPage from "@/app/features/page";
import UseCasesHubPage from "@/app/use-cases/page";
import { PricingPageContent } from "@/components/pricing/pricing-page-content";
import { SeoLandingPageContent } from "@/components/seo/seo-landing-page";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import { convertedDocumentExtensions } from "@/lib/workspace/convert-document";
import { workspaceThemeOptions } from "@/lib/workspace/themes";
import { config as proxyConfig, proxy } from "@/proxy";

describe("SEO hubs, pricing comparison, and AEO surfaces", () => {
  it("renders the /features hub with a single h1, feature cards, deep-dive links, JSON-LD, and footer", () => {
    const { container } = render(<FeaturesHubPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: /markdown viewer features/i })).toBeInTheDocument();
    expect(container.querySelector(".feature-grid")).not.toBeNull();
    expect(container.querySelector(".hub-grid")).not.toBeNull();

    const featurePages = seoLandingPages.filter((page) => page.path.startsWith("/features/"));
    for (const page of featurePages) {
      expect(screen.getAllByRole("link", { name: page.h1 })[0]).toHaveAttribute("href", page.path);
    }

    const jsonLdTypes = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
      (script) => (JSON.parse(script.textContent ?? "{}") as { "@type"?: string })["@type"]
    );
    expect(jsonLdTypes).toEqual(expect.arrayContaining(["BreadcrumbList", "WebSite", "Organization"]));

    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: /faq/i })).toHaveAttribute("href", "/#markdown-viewer-faq");

    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
      shortcuts: Array<{ url: string }>;
    };
    expect(manifest.shortcuts.some((shortcut) => shortcut.url === "/features")).toBe(true);
  });

  it("renders the /use-cases hub with a single h1, workflow cards, JSON-LD, and footer", () => {
    const { container } = render(<UseCasesHubPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: /markdown viewer use cases/i })).toBeInTheDocument();
    expect(container.querySelectorAll(".hub-card")).toHaveLength(4);

    const useCasePages = seoLandingPages.filter((page) => page.path.startsWith("/use-cases/"));
    for (const page of useCasePages) {
      expect(screen.getAllByRole("link", { name: page.h1 })[0]).toHaveAttribute("href", page.path);
    }

    const jsonLdTypes = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
      (script) => (JSON.parse(script.textContent ?? "{}") as { "@type"?: string })["@type"]
    );
    expect(jsonLdTypes).toEqual(expect.arrayContaining(["BreadcrumbList", "WebSite", "Organization"]));

    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: /features/i })).toHaveAttribute("href", "/features");
  });

  it("resolves footer FAQ links back to home on subpages and renders pricing comparison table", () => {
    const pricing = render(<PricingPageContent />);
    const comparisonSection = pricing.container.querySelector(".pricing-comparison");
    expect(comparisonSection).not.toBeNull();
    const comparisonTable = within(comparisonSection as HTMLElement).getByRole("table");
    expect(within(comparisonTable).getByText(/13 themes/i)).toBeInTheDocument();
    expect(within(comparisonTable).getByText(/\.docx/i)).toBeInTheDocument();
    expect(within(pricing.getByRole("contentinfo")).getByRole("link", { name: /faq/i })).toHaveAttribute(
      "href",
      "/#markdown-viewer-faq"
    );
    pricing.unmount();

    const zhPricing = render(<PricingPageContent locale="zh-CN" />);
    expect(zhPricing.container.querySelector(".pricing-comparison__table")).not.toBeNull();
    expect(within(zhPricing.getByRole("contentinfo")).getByRole("link", { name: /常见问题/i })).toHaveAttribute(
      "href",
      "/zh-CN#markdown-viewer-faq"
    );
    zhPricing.unmount();

    const landing = render(<SeoLandingPageContent slug="readme-viewer" />);
    expect(within(landing.getByRole("contentinfo")).getByRole("link", { name: /faq/i })).toHaveAttribute(
      "href",
      "/#markdown-viewer-faq"
    );
    landing.unmount();
  });

  it("keeps AEO markdown and agent discovery files aligned with real app capabilities", () => {
    const llmsTxt = readFileSync("public/llms.txt", "utf8");
    const llmsFullTxt = readFileSync("public/llms-full.txt", "utf8");
    const agentsMd = readFileSync("public/AGENTS.md", "utf8");
    const indexMd = readFileSync("public/index.md", "utf8");
    const indexZhMd = readFileSync("public/index.zh-CN.md", "utf8");

    expect(llmsTxt).toContain("https://markdownviewer.run/features");
    expect(llmsTxt).toContain("https://markdownviewer.run/features/markdown-editor-online");
    expect(llmsTxt).toContain("https://markdownviewer.run/use-cases");
    expect(llmsTxt).toContain("https://markdownviewer.run/llms-full.txt");
    expect(agentsMd).toContain("/llms-full.txt");
    expect(agentsMd).toContain("/index.zh-CN.md");

    expect(indexMd).toContain("Free online Markdown viewer");
    expect(indexMd).not.toContain("是一个可直接在浏览器中");
    expect(indexZhMd).toContain("免费在线 Markdown 查看器");

    expect(workspaceThemeOptions).toHaveLength(13);
    for (const fileText of [llmsFullTxt, indexMd, indexZhMd]) {
      expect(fileText).toContain("13");
      for (const theme of workspaceThemeOptions) {
        expect(fileText).toContain(theme.id);
      }
      for (const ext of convertedDocumentExtensions) {
        expect(fileText).toContain(ext);
      }
    }
  });

  it("negotiates text/markdown for / and /zh-CN with Vary: Accept and redirects lowercase /zh-cn in proxy.ts", () => {
    expect(proxyConfig.matcher).toEqual(["/", "/zh-CN", "/zh-cn", "/zh-cn/:path*"]);

    const lowerZhRes = proxy(new NextRequest("https://markdownviewer.run/zh-cn"));
    expect(lowerZhRes.status).toBe(308);
    expect(lowerZhRes.headers.get("location")).toBe("https://markdownviewer.run/zh-CN");

    const lowerZhSubRes = proxy(new NextRequest("https://markdownviewer.run/zh-cn/pricing?waitlist=confirmed"));
    expect(lowerZhSubRes.status).toBe(308);
    expect(lowerZhSubRes.headers.get("location")).toBe("https://markdownviewer.run/zh-CN/pricing?waitlist=confirmed");

    const enMarkdownRes = proxy(
      new NextRequest("https://markdownviewer.run/", {
        headers: { accept: "text/markdown, text/html;q=0.8" }
      })
    );
    expect(enMarkdownRes.headers.get("Vary")).toBe("Accept");
    expect(enMarkdownRes.headers.get("x-middleware-rewrite")).toBe("https://markdownviewer.run/index.md");

    const zhMarkdownRes = proxy(
      new NextRequest("https://markdownviewer.run/zh-CN", {
        headers: { accept: "text/markdown" }
      })
    );
    expect(zhMarkdownRes.headers.get("Vary")).toBe("Accept");
    expect(zhMarkdownRes.headers.get("x-middleware-rewrite")).toBe("https://markdownviewer.run/index.zh-CN.md");

    const htmlRes = proxy(
      new NextRequest("https://markdownviewer.run/", {
        headers: { accept: "text/html" }
      })
    );
    expect(htmlRes.headers.get("Vary")).toBe("Accept");
    expect(htmlRes.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
