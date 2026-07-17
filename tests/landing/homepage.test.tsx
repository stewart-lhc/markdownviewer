import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import HomePage from "@/app/page";
import ChineseHomePage from "@/app/zh-CN/page";
import { HeroImportActions } from "@/components/landing/hero-import-actions";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";

describe("homepage", () => {
  it("records a new landing view when the hero analytics key changes", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    const { rerender } = render(
      <StrictMode>
        <HeroImportActions entryPoint="home" locale="en" page="home" surface="home" />
      </StrictMode>
    );

    await waitFor(() => {
      expect(dataLayer).toContainEqual({
        event: "landing_view",
        entry_point: "home",
        locale: "en",
        page: "home",
        surface: "home"
      });
    });

    rerender(
      <StrictMode>
        <HeroImportActions entryPoint="home" locale="en" page="home" surface="home" />
      </StrictMode>
    );
    expect(dataLayer).toHaveLength(1);

    rerender(
      <StrictMode>
        <HeroImportActions
          entryPoint="readme-viewer"
          locale="zh-CN"
          page="readme-viewer"
          surface="seo-landing"
        />
      </StrictMode>
    );

    await waitFor(() => {
      expect(dataLayer).toContainEqual({
        event: "landing_view",
        entry_point: "readme-viewer",
        locale: "zh-CN",
        page: "readme-viewer",
        surface: "seo-landing"
      });
    });
    expect(dataLayer).toHaveLength(2);
  });

  it("shows direct actions for file, url, and sample import", () => {
    const { container } = render(<HomePage />);

    expect(screen.getByRole("button", { name: /paste/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^file$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open sample/i })).toHaveAttribute(
      "href",
      "/workspace?sample=starter&entry=home"
    );
    expect(screen.getByLabelText(/markdown source url/i)).toHaveAttribute("name", "source");
    expect(screen.getByRole("button", { name: /^open$/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /updates/i }).some((link) => link.getAttribute("href") === "/changelog")).toBe(true);
    expect(screen.getAllByRole("link", { name: /pricing/i }).some((link) => link.getAttribute("href") === "/pricing")).toBe(true);
    expect(screen.getAllByRole("group", { name: /color mode/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /system/i })[0]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("button", { name: /light/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /dark/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /open navigation breadcrumbs/i })).toBeInTheDocument();
    expect(container.querySelector(".topbar-actions .github-mark")).not.toBeNull();
    expect(container.querySelector(".topbar-actions > .ghost-link.ghost-link--primary")).not.toBeNull();
    expect(container.querySelector(".topbar-actions > .ghost-link.ghost-link--primary + .topbar-breadcrumbs")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: /preview, convert, or share/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /preview and check markdown/i })).toHaveAttribute(
      "href",
      "/workspace?intent=preview&entry=home"
    );
    expect(screen.getByRole("link", { name: /convert a document/i })).toHaveAttribute(
      "href",
      "/workspace?intent=convert&entry=home"
    );
    expect(screen.getByRole("link", { name: /create a readable share/i })).toHaveAttribute(
      "href",
      "/workspace?intent=share&entry=home"
    );
    expect(container.querySelector(".intent-grid--jobs")?.querySelectorAll(".intent-card")).toHaveLength(3);
    expect(container.querySelector(".intent-grid--directory")?.querySelectorAll(".intent-card")).toHaveLength(7);
    const faqHeading = screen.getByRole("heading", { level: 2, name: "FAQ" });
    const faqSection = faqHeading.closest("section");
    expect(faqSection).not.toBeNull();
    expect(within(faqSection as HTMLElement).getAllByRole("article")).toHaveLength(6);
    expect(
      within(faqSection as HTMLElement).getByRole("heading", {
        level: 3,
        name: /preview a readme file online/i
      })
    ).toBeInTheDocument();
    expect(
      within(faqSection as HTMLElement).getByRole("heading", {
        level: 3,
        name: /support mermaid diagrams/i
      })
    ).toBeInTheDocument();
    const faqJsonLd = Array.from(container.querySelectorAll('script[type="application/ld+json"]'))
      .map((script) => JSON.parse(script.textContent ?? "{}") as { "@type"?: string; mainEntity?: unknown[] })
      .find((entry) => entry["@type"] === "FAQPage");
    expect(faqJsonLd?.mainEntity).toHaveLength(6);
    expect(container.querySelector(".workflow-link-bar")).not.toBeInTheDocument();
    expect(container.querySelector(".site-footer__workflows")).toBeInTheDocument();
    expect(within(container.querySelector(".site-footer__workflows") as HTMLElement).getByRole("link", { name: /readme viewer online/i })).toHaveAttribute(
      "href",
      "/use-cases/readme-viewer"
    );
    const preview = container.querySelector(".hero-preview .markdown-body--compact");

    expect(preview).toBeInTheDocument();
    expect(within(preview as HTMLElement).getByRole("heading", { level: 2, name: /markdown feature atlas/i })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelector(".hero-preview .code-frame")).toBeInTheDocument();
    expect(container.querySelector(".hero-preview .mermaid-compact")).toBeInTheDocument();

    expect(container.querySelector(".feature-grid")).not.toBeInTheDocument();
  });

  it("renders a formal site footer with company and legal links", () => {
    render(<HomePage />);

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /about us/i })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: /terms of service/i })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: /contact/i })).toHaveAttribute("href", "/contact");
    const friendlyLinks = screen.getByLabelText(/friendly links/i);
    expect(friendlyLinks.closest(".site-footer__friends-card")).not.toBeNull();
    expect(screen.queryByText(/use the viewer responsibly/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/local files and pasted markdown stay/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /launched on.*tiny startups/i })).toHaveAttribute(
      "href",
      "https://www.tinystartups.com/startup/markdown-viewer"
    );
    expect(within(friendlyLinks).getByRole("link", { name: /launched on.*tiny startups/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /uneed/i })).not.toBeInTheDocument();
    expect(document.querySelector(".site-footer__bottom .site-footer__launch-badges")).toBeNull();
    expect(screen.queryByAltText(/uneed/i)).not.toBeInTheDocument();
    expect(screen.getByText(/© 2026 markdownviewer\.run/i)).toBeInTheDocument();
  });

  it("renders the Chinese landing page copy and localized workspace links", () => {
    render(<ChineseHomePage />);

    expect(screen.getByRole("heading", { level: 1, name: /在线 markdown 查看器/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /工作区/i })[0]).toHaveAttribute("href", "/zh-CN/workspace");
    expect(screen.getAllByRole("link", { name: "en" }).some((link) => link.getAttribute("href") === "/")).toBe(true);
    expect(screen.getAllByRole("link", { name: /更新/i })[0]).toHaveAttribute("href", "/zh-CN/changelog");
    expect(screen.getAllByRole("link", { name: /定价/i }).some((link) => link.getAttribute("href") === "/zh-CN/pricing")).toBe(true);
    expect(screen.getAllByRole("group", { name: /颜色模式/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^打开$/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /预览、转换或分享/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "常见问题" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: /如何在线预览 readme 文件/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /预览并检查 markdown/i })).toHaveAttribute(
      "href",
      "/zh-CN/workspace?intent=preview&entry=home"
    );
    expect(screen.getByRole("link", { name: /创建可读分享/i })).toHaveAttribute(
      "href",
      "/zh-CN/workspace?intent=share&entry=home"
    );
  });

  it("records the homepage funnel without document content or file names", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    render(
      <StrictMode>
        <HomePage />
      </StrictMode>
    );

    await waitFor(() => {
      expect(
        dataLayer.filter(
          (entry) =>
            typeof entry === "object" &&
            entry !== null &&
            "event" in entry &&
            entry.event === "landing_view" &&
            "entry_point" in entry &&
            entry.entry_point === "home"
        )
      ).toEqual([
        {
          event: "landing_view",
          entry_point: "home",
          locale: "en",
          page: "home",
          surface: "home"
        }
      ]);
    });

    fireEvent.click(screen.getByRole("button", { name: /^file$/i }));

    expect(dataLayer).toContainEqual({
      event: "source_selected",
      entry_point: "home",
      locale: "en",
      source_kind: "file-import",
      surface: "home"
    });
    expect(JSON.stringify(dataLayer)).not.toMatch(/document_title|source_input|share_id/);
  });

  it("hands a file to the workspace with explicit low-cardinality attribution", async () => {
    const dataLayer: unknown[] = [];
    const file = new File(["# Landing file"], "private-roadmap.md", { type: "text/markdown" });

    Object.defineProperty(file, "text", {
      configurable: true,
      value: vi.fn().mockResolvedValue("# Landing file")
    });
    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    render(<HomePage />);
    fireEvent.change(screen.getByLabelText(/upload markdown/i), {
      target: { files: [file] }
    });

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(pendingWorkspaceImportKey) ?? "{}")).toEqual(
        expect.objectContaining({
          entryPoint: "home",
          sourceKind: "file-import"
        })
      );
    });
    expect(JSON.stringify(dataLayer)).not.toContain("private-roadmap.md");
  });

  it("hands a paste to the workspace with paste attribution", async () => {
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn().mockResolvedValue("# Landing paste")
      }
    });

    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: /paste/i }));

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(pendingWorkspaceImportKey) ?? "{}")).toEqual(
        expect.objectContaining({
          entryPoint: "home",
          sourceKind: "paste"
        })
      );
    });
  });
});
