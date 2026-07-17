import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import WorkspacePage from "@/app/workspace/page";
import ChineseWorkspacePage from "@/app/zh-CN/workspace/page";
import {
  buildWorkspaceMetadata,
  isRemoteWorkspaceSource
} from "@/components/workspace/workspace-page-content";

const initialDocumentFixture = vi.hoisted(() => ({
  value: undefined as
    | undefined
    | {
        analyticsContext: { importOutcome: "success"; sourceKind: "remote-url" };
        markdown: string;
        sourceContext: {
          kind: "remote";
          documentUrl: string;
        };
        sourceInput: string;
      }
}));

vi.mock("@/lib/workspace/resolve-initial-document", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/workspace/resolve-initial-document")>();

  return {
    ...actual,
    resolveInitialWorkspaceDocument: (...args: Parameters<typeof actual.resolveInitialWorkspaceDocument>) =>
      initialDocumentFixture.value
        ? Promise.resolve(initialDocumentFixture.value)
        : actual.resolveInitialWorkspaceDocument(...args)
  };
});

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers())
}));

vi.mock("@/lib/server/import-rate-limit", () => ({
  enforceImportRateLimit: vi.fn(async () => undefined)
}));

afterEach(() => {
  initialDocumentFixture.value = undefined;
  vi.unstubAllGlobals();
});

describe("workspace page", () => {
  it("recognizes direct and protocol-handler remote sources before applying the SSR guard", () => {
    expect(isRemoteWorkspaceSource("https://example.com/README.md")).toBe(true);
    expect(
      isRemoteWorkspaceSource(
        "web+markdownviewer:https%3A%2F%2Fexample.com%2FREADME.md"
      )
    ).toBe(true);
    expect(isRemoteWorkspaceSource("# Local Markdown")).toBe(false);
  });

  it("opens into the split core canvas with minimal controls", async () => {
    const page = await WorkspacePage({
      searchParams: Promise.resolve({})
    });

    render(page);

    expect(screen.getByRole("complementary", { name: /open tabs/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /new tab/i })).toBeInTheDocument();
    expect(document.querySelector(".workspace-header-title")).not.toBeInTheDocument();
    expect(screen.getByTestId("workspace-grid")).toHaveAttribute("data-mode", "split");
    expect(screen.getByTestId("source-panel")).toBeInTheDocument();
    expect(screen.getByTestId("preview-panel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /template: paper/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /template: paper/i }).closest(".toolbar")).toBeNull();
    expect(screen.getByRole("button", { name: /template: paper/i }).closest(".workspace-pane-header--preview")).not.toBeNull();
    expect(screen.getByLabelText(/^preview font$/i).closest(".workspace-pane-header--preview")).not.toBeNull();
    expect(screen.getByRole("button", { name: /increase preview font size/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /increase preview margin/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^more$/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /export html/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /export pdf/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /markdownviewer home/i }).closest(".workspace-tabs-nav")).not.toBeNull();
    expect(screen.getByRole("link", { name: "中" })).toHaveAttribute("href", "/zh-CN/workspace");
    expect(screen.getByRole("button", { name: /^url$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /contents/i }).closest(".workspace-toc")).not.toBeNull();
    expect(screen.queryByText(/document workspace/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/reader preview/i)).not.toBeInTheDocument();
  });

  it("opens the Chinese workspace with localized controls", async () => {
    const page = await ChineseWorkspacePage({
      searchParams: Promise.resolve({})
    });

    render(page);

    expect(screen.getByRole("complementary", { name: /打开的标签/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /新建标签/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /模板：纸张/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /增大预览留白/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^url$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /markdownviewer 首页/i })).toHaveAttribute("href", "/zh-CN/");
    expect(screen.getByRole("link", { name: "en" })).toHaveAttribute("href", "/workspace");
  });

  it("marks query-driven workspace states noindex with canonical metadata", () => {
    const metadata = buildWorkspaceMetadata("en", { intent: "preview", entry: "home" });

    expect(metadata.title).toEqual({ absolute: "Markdown Preview Workspace" });
    expect(metadata.alternates?.canonical).toBe("/workspace");
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("uses fixture-specific noindex metadata for the compatibility sample", () => {
    const englishMetadata = buildWorkspaceMetadata("en", { sample: "compatibility-v1" });
    const chineseMetadata = buildWorkspaceMetadata("zh-CN", { sample: "compatibility-v1" });

    expect(englishMetadata.title).toEqual({
      absolute: "Markdown Rendering Compatibility Fixture Workspace"
    });
    expect(englishMetadata.description).toBe(
      "Inspect the versioned Markdown rendering fixture for CommonMark, GFM, Mermaid, KaTeX, relative resources, and safety cases."
    );
    expect(englishMetadata.alternates?.canonical).toBe("/workspace");
    expect(englishMetadata.robots).toEqual({ index: false, follow: true });

    expect(chineseMetadata.title).toEqual({
      absolute: "Markdown 渲染兼容性测试样例工作区"
    });
    expect(chineseMetadata.description).toBe(
      "检查版本化的 Markdown 渲染测试样例，覆盖 CommonMark、GFM、Mermaid、KaTeX、相对资源与安全用例。"
    );
    expect(chineseMetadata.alternates?.canonical).toBe("/zh-CN/workspace");
    expect(chineseMetadata.robots).toEqual({ index: false, follow: true });
  });

  it("provides an accessible H1 for an intentionally blank workspace state", async () => {
    const page = await WorkspacePage({ searchParams: Promise.resolve({ intent: "preview" }) });

    render(page);

    expect(screen.getByRole("heading", { level: 1, name: /online markdown viewer workspace/i })).toBeInTheDocument();
  });

  it("carries landing attribution and Sample classification through the server page boundary", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });
    const page = await WorkspacePage({
      searchParams: Promise.resolve({
        entry: "markdown-math-preview",
        sample: "math"
      })
    });

    render(page);

    await waitFor(() => {
      expect(dataLayer).toContainEqual(
        expect.objectContaining({
          entry_point: "markdown-math-preview",
          event: "first_render",
          source_kind: "sample"
        })
      );
    });
    expect(dataLayer).not.toContainEqual(
      expect.objectContaining({
        event: "activation_completed"
      })
    );
  });

  it("carries a remote document context through the server page boundary", async () => {
    initialDocumentFixture.value = {
      analyticsContext: { importOutcome: "success", sourceKind: "remote-url" },
      markdown: "# Remote\n\n![Remote shot](./images/shot.png)",
      sourceContext: {
        kind: "remote",
        documentUrl: "https://example.com/docs/README.md"
      },
      sourceInput: "https://example.com/docs/README.md"
    };
    const page = await WorkspacePage({
      searchParams: Promise.resolve({ source: "https://example.com/docs/README.md" })
    });

    render(page);

    expect(await screen.findByRole("img", { name: "Remote shot" })).toHaveAttribute(
      "src",
      "https://example.com/docs/images/shot.png"
    );
  });
});
