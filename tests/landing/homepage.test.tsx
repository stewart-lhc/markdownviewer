import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import HomePage, { metadata as homeMetadata } from "@/app/page";
import ChineseHomePage, { metadata as chineseMetadata } from "@/app/zh-CN/page";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";

describe("homepage", () => {
  it("preserves the published English and Chinese page titles and descriptions", () => {
    expect(homeMetadata).toMatchObject({
      title: { absolute: "Markdown Viewer Online — Live Preview & Free MD Editor" },
      description:
        "Free, open-source online Markdown viewer and live MD editor. Preview README.md, GFM tables, Mermaid diagrams, and KaTeX math right in your browser."
    });
    expect(chineseMetadata).toMatchObject({
      title: { absolute: "在线 Markdown 查看器 — 免费开源 MD 实时预览与编辑器" },
      description:
        "免费开源的在线 Markdown 查看器与实时编辑器。无需登录，直接在浏览器中预览 README.md、GFM 表格、Mermaid 图表与 KaTeX 公式，支持文档转换与短链分享。"
    });
  });

  it("keeps remote import optional and returns focus after Escape", async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    const toggle = screen.getByRole("button", { name: "From URL" });
    const field = screen.getByLabelText(/markdown source url/i);
    expect(field).not.toBeVisible();
    await user.click(toggle);
    expect(field).toHaveFocus();
    expect(field.closest("form")).toHaveAttribute("action", "/workspace");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(toggle).toHaveFocus();
    expect(field).not.toBeVisible();
  });

  it("renders the full embedded workspace (no sidebar), SEO/AEO structure, directory, and 8-item FAQ", () => {
    const { container } = render(<HomePage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: /^markdown viewer online$/i })).toBeInTheDocument();

    expect(container.querySelector(".workspace-page--embedded")).toBeInTheDocument();
    expect(container.querySelector(".workspace-tabs-rail")).toBeNull();
    expect(screen.getByRole("button", { name: /paste/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^open file$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open sample/i })).toHaveAttribute(
      "href",
      "/workspace?sample=starter&entry=home"
    );
    expect(screen.getByLabelText(/markdown source url/i)).toHaveAttribute("name", "source");
    fireEvent.click(screen.getByRole("button", { name: "From URL" }));
    expect(screen.getAllByRole("button", { name: /^open$/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /open in workspace/i })).toBeInTheDocument();

    expect(screen.getAllByRole("link", { name: /updates/i }).some((link) => link.getAttribute("href") === "/changelog")).toBe(true);
    expect(screen.getAllByRole("link", { name: /pricing/i }).some((link) => link.getAttribute("href") === "/pricing")).toBe(true);
    expect(screen.getAllByRole("link", { name: "中" }).some((link) => link.getAttribute("href") === "/zh-CN")).toBe(true);
    expect(screen.getAllByRole("group", { name: /color mode/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /system/i })[0]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("button", { name: /light/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /dark/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /open navigation breadcrumbs/i })).toBeInTheDocument();
    expect(container.querySelector(".topbar-actions .github-mark")).not.toBeNull();
    expect(container.querySelector(".topbar-actions > .ghost-link.ghost-link--primary")).not.toBeNull();
    expect(container.querySelector(".topbar-actions > .ghost-link.ghost-link--primary + .topbar-breadcrumbs")).not.toBeNull();

    const preview = container.querySelector('[data-testid="preview-scroll-region"] .markdown-body');
    expect(preview).toBeInTheDocument();
    expect(within(preview as HTMLElement).getByRole("heading", { level: 2, name: "Alpine Journal" })).toHaveAttribute(
      "data-heading-depth",
      "1"
    );
    expect(within(preview as HTMLElement).getByRole("img", { name: /sunrise in the alps/i })).toHaveAttribute(
      "src",
      "/alps.webp"
    );
    fireEvent.click(screen.getByRole("button", { name: "Choose a sample" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "README.md" }));
    expect(within(preview as HTMLElement).getByRole("heading", { level: 2, name: /markdown feature atlas/i })).toBeInTheDocument();
    expect(container.querySelector('[data-testid="preview-scroll-region"] .code-frame')).toBeInTheDocument();

    expect(container.querySelector(".aeo-definition")).toBeInTheDocument();
    expect(container.querySelectorAll(".home-guide > details[open]")).toHaveLength(0);
    expect(container.querySelectorAll(".aeo-definition li")).toHaveLength(3);
    expect(screen.getByRole("heading", { level: 2, name: /what can you do with this md file viewer/i })).toBeInTheDocument();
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
    expect(container.querySelectorAll(".home-guide a[rel=nofollow]")).toHaveLength(3);
    expect(container.querySelectorAll(".home-directory h3 a")).toHaveLength(8);

    const faqHeading = screen.getByRole("heading", { level: 2, name: "FAQ" });
    fireEvent.click(faqHeading);
    const faqSection = faqHeading.closest("details")?.querySelector("section");
    expect(faqSection).not.toBeNull();
    expect(faqSection?.querySelectorAll("details.faq-accordion")).toHaveLength(8);
    expect(faqSection?.querySelectorAll("details[open]")).toHaveLength(0);
    expect(
      within(faqSection as HTMLElement).getByRole("heading", {
        level: 3,
        name: /preview a readme file online/i
      })
    ).toBeInTheDocument();
    expect(
      within(faqSection as HTMLElement).getByRole("heading", {
        level: 3,
        name: /support mermaid files and diagrams/i
      })
    ).toBeInTheDocument();

    const jsonLdScripts = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
      (script) => JSON.parse(script.textContent ?? "{}") as Record<string, unknown>
    );
    expect(jsonLdScripts.map((entry) => entry["@type"])).toEqual(
      expect.arrayContaining(["SoftwareApplication", "FAQPage", "WebSite", "Organization"])
    );
    expect(jsonLdScripts.find((entry) => entry["@type"] === "SoftwareApplication")).toMatchObject({
      "@type": "SoftwareApplication",
      inLanguage: "en",
      isAccessibleForFree: true,
      license: "https://github.com/stewart-lhc/markdownviewer/blob/main/LICENSE",
      url: "https://markdownviewer.run/"
    });
    const faqJsonLd = jsonLdScripts.find((entry) => entry["@type"] === "FAQPage") as
      | { "@type"?: string; mainEntity?: unknown[] }
      | undefined;
    expect(faqJsonLd?.mainEntity).toHaveLength(8);

    const capabilitySection = container.querySelector(".capability-matrix");
    expect(capabilitySection).not.toBeNull();
    const capabilityTable = within(capabilitySection as HTMLElement).getByRole("table");
    expect(within(capabilityTable).getAllByRole("row").length).toBeGreaterThanOrEqual(5);
    expect(within(capabilityTable).getByText(/13 reader themes/i)).toBeInTheDocument();
    expect(within(capabilityTable).getByText(/\.docx/i)).toBeInTheDocument();

    expect(container.querySelector(".home-directory")).toBeInTheDocument();
    expect(within(container.querySelector(".home-directory") as HTMLElement).getByRole("link", { name: /review a readme/i })).toHaveAttribute(
      "href",
      "/use-cases/readme-viewer"
    );
    for (const id of ["use-cases", "features"]) {
      const section = container.querySelector(`#${id}`);
      expect(section).toBeVisible();
      expect(section?.closest("details")).toBeNull();
      expect(section?.querySelectorAll("article")).toHaveLength(4);
      expect(container.querySelector(`.topbar a[href="#${id}"]`)).toBeInTheDocument();
    }
    expect(container.querySelectorAll("#features .feature-result")).toHaveLength(4);
  });

  it("updates live preview while editing, switches presets and modes, and hands off to Workspace", async () => {
    const user = userEvent.setup();
    const assignSpy = vi.fn();

    Object.defineProperty(window, "location", {
      configurable: true,
      value: { assign: assignSpy }
    });

    const { container } = render(<HomePage />);

    await user.click(screen.getByRole("button", { name: /^raw$/i }));
    const editor = screen.getByRole("textbox") as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: "# Live Workbench Heading\n\nUpdated **live** body." } });

    const preview = container.querySelector('[data-testid="preview-scroll-region"] .markdown-body') as HTMLElement;
    expect(within(preview).getByRole("heading", { level: 2, name: "Live Workbench Heading" })).toBeInTheDocument();
    expect(within(preview).getByText("live").tagName).toBe("STRONG");

    await user.click(screen.getByRole("button", { name: "Choose a sample" }));
    await user.click(screen.getByRole("menuitemradio", { name: "GFM & Code" }));
    await waitFor(() =>
      expect(within(preview).getByRole("heading", { level: 2, name: /release checklist/i })).toBeInTheDocument()
    );

    await user.click(screen.getByRole("button", { name: /^editor$/i }));
    expect(screen.getByTestId("source-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("preview-panel")).toBeNull();

    await user.click(screen.getByRole("button", { name: /^preview$/i }));
    expect(screen.getByTestId("preview-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("source-panel")).toBeNull();

    await user.click(screen.getByRole("button", { name: /^split$/i }));
    expect(screen.getByTestId("source-panel")).toBeInTheDocument();
    expect(screen.getByTestId("preview-panel")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /open in workspace/i }));
    const saved = JSON.parse(window.localStorage.getItem(pendingWorkspaceImportKey) ?? "{}") as { markdown?: string };
    expect(saved.markdown).toContain("Release Checklist");
    expect(assignSpy).toHaveBeenCalledWith("/workspace?import=file&entry=home");
  });

  it("renders a formal site footer with company and legal links", () => {
    render(<HomePage />);

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /about us/i })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: /terms of service/i })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: /contact/i })).toHaveAttribute("href", "/contact");
    expect(within(screen.getByRole("contentinfo")).getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "href",
      "#markdown-viewer-faq"
    );
    expect(screen.getByRole("link", { name: /launched on.*tiny startups/i })).toHaveAttribute(
      "href",
      "https://www.tinystartups.com/startup/markdown-viewer"
    );
    expect(screen.getByText(/© 2026 markdownviewer\.run/i)).toBeInTheDocument();
  });

  it("renders the Chinese landing page copy, embedded workspace, and localized workspace links", () => {
    const { container } = render(<ChineseHomePage />);

    expect(screen.getByRole("heading", { level: 1, name: /^在线 markdown 查看器$/i })).toBeInTheDocument();
    expect(container.querySelector(".workspace-page--embedded")).toBeInTheDocument();
    expect(container.querySelector(".workspace-tabs-rail")).toBeNull();
    expect(screen.getAllByRole("link", { name: /工作区/i })[0]).toHaveAttribute("href", "/zh-CN/workspace");
    expect(screen.getAllByRole("link", { name: "en" }).some((link) => link.getAttribute("href") === "/")).toBe(true);
    expect(screen.getAllByRole("link", { name: /更新/i })[0]).toHaveAttribute("href", "/zh-CN/changelog");
    expect(screen.getAllByRole("link", { name: /定价/i }).some((link) => link.getAttribute("href") === "/zh-CN/pricing")).toBe(true);
    expect(screen.getAllByRole("group", { name: /颜色模式/i }).length).toBeGreaterThan(0);
    fireEvent.click(within(container.querySelector(".home-import") as HTMLElement).getByRole("button", { name: "链接" }));
    expect(screen.getAllByRole("button", { name: /^打开$/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /在工作区打开/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /这款在线 markdown 查看器能完成哪些文档任务/i })).toBeInTheDocument();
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
    expect(screen.getAllByRole("link", { name: /功能总览/i })[0]).toHaveAttribute("href", "/features");
    expect(screen.getByRole("link", { name: "全部使用场景" })).toHaveAttribute("href", "/use-cases");
    expect(container.querySelectorAll(".home-directory h3 a")).toHaveLength(8);
    expect(container.querySelectorAll("details.faq-accordion")).toHaveLength(8);

    const capabilitySection = container.querySelector(".capability-matrix");
    expect(capabilitySection).not.toBeNull();
    expect(within(capabilitySection as HTMLElement).getByRole("table")).toBeInTheDocument();

    const jsonLdScripts = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
      (script) => JSON.parse(script.textContent ?? "{}") as Record<string, unknown>
    );
    expect(jsonLdScripts.map((entry) => entry["@type"])).toEqual(
      expect.arrayContaining(["SoftwareApplication", "FAQPage", "WebSite", "Organization"])
    );
    expect(jsonLdScripts.find((entry) => entry["@type"] === "SoftwareApplication")).toMatchObject({
      inLanguage: "zh-CN",
      url: "https://markdownviewer.run/zh-CN"
    });
  });

  it("records the homepage funnel without document content or file names", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    render(<HomePage />);

    await waitFor(() => {
      expect(dataLayer).toContainEqual({
        event: "landing_view",
        locale: "en",
        page: "home",
        surface: "home"
      });
    });

    fireEvent.click(screen.getByRole("button", { name: /^open file$/i }));

    expect(dataLayer).toContainEqual({
      event: "source_selected",
      locale: "en",
      source_kind: "file-import",
      surface: "home"
    });
    expect(JSON.stringify(dataLayer)).not.toMatch(/document_title|source_input|share_id/);
  });
});
