import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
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
    const user = userEvent.setup();
    const page = await WorkspacePage({
      searchParams: Promise.resolve({})
    });

    render(page);

    expect(screen.getByRole("complementary", { name: /open tabs/i })).toBeInTheDocument();
    const open = screen.getByRole("button", { name: /open in new tab/i });
    expect(screen.getByRole("button", { name: "Blank" })).toBeInTheDocument();
    expect(document.querySelector(".workspace-header-title")).not.toBeInTheDocument();
    expect(screen.getByTestId("workspace-grid")).toHaveAttribute("data-mode", "split");
    expect(screen.getByTestId("source-panel")).toBeInTheDocument();
    expect(screen.getByTestId("preview-panel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /template: paper/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /template: paper/i }).closest(".toolbar")).toBeNull();
    expect(screen.getByRole("button", { name: /template: paper/i }).closest(".workspace-pane-header--preview")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Split" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Download Markdown" })).toBeVisible();
    const typography = screen.getByRole("button", { name: "Typography" });
    expect(typography).toHaveAttribute("aria-expanded", "false");
    await user.click(typography);
    expect(screen.getByLabelText(/^preview font$/i).closest(".workspace-pane-header--preview")).not.toBeNull();
    expect(screen.getByRole("button", { name: /increase preview font size/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /increase preview margin/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset typography" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(typography).toHaveAttribute("aria-expanded", "false");
    expect(typography).toHaveFocus();
    expect(screen.getByRole("button", { name: "Export" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menuitem", { name: /export html/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /export pdf/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /markdownviewer home/i }).closest(".workspace-tabs-nav")).not.toBeNull();
    expect(screen.getByRole("link", { name: "中" })).toHaveAttribute("href", "/zh-CN/workspace");
    expect(screen.getByRole("button", { name: /contents/i }).closest(".workspace-toc")).not.toBeNull();
    expect(screen.queryByText(/document workspace/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/reader preview/i)).not.toBeInTheDocument();
    await user.click(open);
    const dialog = await screen.findByRole("dialog", { name: "New tab" });
    expect(within(dialog).getByLabelText("Markdown source URL")).toHaveValue("");
    expect(within(dialog).getByRole("button", { name: "File" })).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Paste" })).toBeVisible();
  });

  it("opens the Chinese workspace with localized controls", async () => {
    const user = userEvent.setup();
    const page = await ChineseWorkspacePage({
      searchParams: Promise.resolve({})
    });

    render(page);

    expect(screen.getByRole("heading", { name: "Markdown 功能示例", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: /打开的标签/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "空白" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /模板：纸张/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "排版" }));
    expect(screen.getByRole("button", { name: /增大预览留白/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "恢复默认值" })).toBeVisible();
    expect(screen.getByRole("button", { name: "导出" })).toBeVisible();
    expect(screen.getByRole("button", { name: "下载 Markdown" })).toBeVisible();
    expect(screen.getByRole("link", { name: /markdownviewer 首页/i })).toHaveAttribute("href", "/zh-CN/");
    expect(screen.getByRole("link", { name: "en" })).toHaveAttribute("href", "/workspace");
    await user.click(screen.getByRole("button", { name: "在新标签打开" }));
    const dialog = await screen.findByRole("dialog", { name: "新建标签" });
    expect(within(dialog).getByLabelText("Markdown 来源 URL")).toHaveValue("");
    expect(within(dialog).getByText(/由服务器读取/)).toBeVisible();
  });

  it("marks query-driven workspace states noindex with canonical metadata", () => {
    const metadata = buildWorkspaceMetadata("en", { intent: "preview", entry: "home" });

    expect(metadata.title).toEqual({ absolute: "Markdown Preview Workspace" });
    expect(metadata.alternates?.canonical).toBe("https://markdownviewer.run/workspace");
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("provides an accessible H1 for an intentionally blank workspace state", async () => {
    const page = await WorkspacePage({ searchParams: Promise.resolve({ intent: "preview" }) });

    render(page);

    expect(screen.getByRole("heading", { level: 1, name: /online markdown viewer workspace/i })).toBeInTheDocument();
  });

  it("carries a remote document context through the server page boundary", async () => {
    initialDocumentFixture.value = {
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
