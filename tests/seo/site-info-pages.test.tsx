import { render, screen, within } from "@testing-library/react";
import { SiteInfoPageContent } from "@/components/site-info/site-info-page-content";
import { buildSiteInfoMetadata } from "@/lib/site-info-pages";

describe("site info pages", () => {
  it("renders the English contact page with a Cloudflare-safe email action", () => {
    render(<SiteInfoPageContent slug="contact" />);

    expect(screen.getByRole("heading", { level: 1, name: "Contact" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /email contact/i })).toBeInTheDocument();
    expect(screen.getByText(/use the email action/i)).toBeInTheDocument();
    const relatedNav = screen.getByRole("navigation", { name: /site pages/i });
    expect(within(relatedNav).getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy");
    expect(screen.getAllByRole("link", { name: /privacy policy/i }).some((link) => link.getAttribute("href") === "/privacy")).toBe(true);
  });

  it("renders the Chinese privacy page with localized legal navigation", () => {
    render(<SiteInfoPageContent locale="zh-CN" slug="privacy" />);

    expect(screen.getByRole("heading", { level: 1, name: "隐私政策" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "发送邮件" })).toBeInTheDocument();
    const relatedNav = screen.getByRole("navigation", { name: /站点页面/i });
    expect(within(relatedNav).getByRole("link", { name: "服务条款" })).toHaveAttribute("href", "/zh-CN/terms");
    expect(screen.getAllByRole("link", { name: "服务条款" }).some((link) => link.getAttribute("href") === "/zh-CN/terms")).toBe(true);
  });

  it("builds canonical and alternate metadata for site info pages", () => {
    const metadata = buildSiteInfoMetadata("terms", "zh-CN");

    expect(metadata.alternates?.canonical).toBe("https://markdownviewer.run/zh-CN/terms");
    expect(metadata.alternates?.languages).toMatchObject({
      en: "https://markdownviewer.run/terms",
      "zh-CN": "https://markdownviewer.run/zh-CN/terms",
      "x-default": "https://markdownviewer.run/terms"
    });
  });
});
