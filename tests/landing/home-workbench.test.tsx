import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomeDraftProvider, HomeWorkspaceAction } from "@/components/landing/home-draft";
import { HomeWorkbench } from "@/components/landing/home-workbench";
import { getMessages } from "@/lib/i18n/messages";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";
import { workspaceTabsStorageKey } from "@/lib/workspace/workspace-session";

function renderWorkbench(locale: "en" | "zh-CN" = "en") {
  const { landing, workspace } = getMessages(locale);
  return render(
    <HomeDraftProvider>
      <HomeWorkspaceAction locale={locale} label={landing.nav.workspace} />
      <HomeWorkbench
        heroMessages={landing.hero}
        importUrlPlaceholder={workspace.tabs.importUrlPlaceholder}
        locale={locale}
        statusMessages={workspace.status}
        toolbarMessages={workspace.toolbar}
      />
    </HomeDraftProvider>
  );
}

describe("home workbench (embedded full Workspace)", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    window.localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("mounts the full Workspace without the left sidebar and isolates themes from the document", () => {
    const { container } = renderWorkbench();

    expect(container.querySelector(".workspace-page--embedded")).toBeInTheDocument();
    expect(container.querySelector(".workspace-tabs-rail")).toBeNull();
    expect(container.querySelector(".workspace-sidebar-resizer")).toBeNull();
    expect(screen.getByTestId("source-panel")).toBeInTheDocument();
    expect(screen.getByTestId("preview-panel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^rich$/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^raw$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /typography/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /immersive reading/i })).toBeInTheDocument();

    // Selecting a theme inside the embedded Workspace must NOT mutate html[data-theme]
    fireEvent.click(screen.getByRole("button", { name: /template:/i }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /sepia/i }));
    expect(container.querySelector(".workspace-page--embedded")).toHaveAttribute("data-theme", "sepia");
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("navigates the sample menu, restores focus and dismisses outside without changing the document", () => {
    renderWorkbench();
    const trigger = screen.getByRole("button", { name: "Choose a sample" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const selected = screen.getByRole("menuitemradio", { checked: true });
    expect(selected).toHaveFocus();
    fireEvent.keyDown(selected, { key: "End" });
    expect(screen.getByRole("menuitemradio", { name: "Mermaid & Math" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveTextContent("Alpine.md");
  });

  it("sends both workspace actions the same draft without replacing the saved session", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    const old = JSON.stringify({ version: 1, activeTabId: "1", tabs: [{ id: "1", markdown: "# Prior" }] });
    localStorage.setItem(workspaceTabsStorageKey, old);
    renderWorkbench();

    fireEvent.click(screen.getByRole("button", { name: /^raw$/i }));
    const markdown = "# Today's notes\n\nA new draft.";
    fireEvent.change(screen.getByRole("textbox"), { target: { value: markdown } });

    const actions = screen.getAllByRole("button", { name: "Edit in Workspace" });
    expect(actions).toHaveLength(2);
    for (const action of actions) {
      localStorage.removeItem(pendingWorkspaceImportKey);
      fireEvent.click(action);
      expect(JSON.parse(localStorage.getItem(pendingWorkspaceImportKey) ?? "{}")).toMatchObject({
        markdown,
        sourceInput: ""
      });
      expect(localStorage.getItem(workspaceTabsStorageKey)).toBe(old);
    }
    expect(assign).toHaveBeenCalledTimes(2);
    expect(assign).toHaveBeenCalledWith("/workspace?import=file&entry=home");
    expect(screen.getByRole("link", { name: /continue your last workspace/i })).toHaveAttribute("href", "/workspace");
  });

  it("keeps the editor open if the browser cannot store the draft", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    renderWorkbench();
    fireEvent.click(screen.getByRole("button", { name: /^raw$/i }));
    const editor = screen.getByRole("textbox");
    fireEvent.change(editor, { target: { value: "Leave my draft alone" } });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota", "QuotaExceededError");
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Edit in Workspace" })[0]);
    expect(assign).not.toHaveBeenCalled();
    expect(screen.getByText(/could not save this draft locally/i)).toBeVisible();
    expect(editor).toHaveValue("Leave my draft alone");
  });

  it("starts on preview on small screens and preserves a Chinese draft across sample changes", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query.includes("720") || query.includes("900"),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }))
    );
    renderWorkbench("zh-CN");
    expect(screen.getByRole("button", { name: "预览" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByTestId("source-panel")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "编辑器" }));
    fireEvent.click(screen.getByRole("button", { name: /^(raw|源码|纯文本)$/i }));
    const editor = screen.getByRole("textbox");
    fireEvent.change(editor, { target: { value: "一行\n两行🌟" } });
    fireEvent.click(screen.getByRole("button", { name: "选择示例" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "GFM 与代码" }));
    await waitFor(() =>
      expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toContain("发布检查清单")
    );
    fireEvent.click(screen.getByRole("button", { name: "恢复上一份草稿" }));
    await waitFor(() =>
      expect(screen.getByRole("textbox")).toHaveValue("一行\n两行🌟")
    );
  });

  it("restores split mode when widening after auto-collapse, but respects manual mode choices", () => {
    let matches = false;
    const listeners = new Set<() => void>();
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        get matches() {
          return (query.includes("720") || query.includes("900")) && matches;
        },
        addEventListener: (_event: string, cb: () => void) => {
          listeners.add(cb);
        },
        removeEventListener: (_event: string, cb: () => void) => {
          listeners.delete(cb);
        }
      }))
    );

    const notify = () => {
      act(() => {
        listeners.forEach((cb) => cb());
      });
    };

    try {
      const { container } = renderWorkbench();
      const grid = container.querySelector('[data-testid="workspace-grid"]')!;
      expect(grid).toHaveAttribute("data-mode", "split");

      // Transient tiny width (e.g., browser capture) is ignored
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1 });
      matches = true;
      notify();
      expect(grid).toHaveAttribute("data-mode", "split");

      // Real narrow viewport auto-collapses split -> preview, widening restores split
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
      notify();
      expect(grid).toHaveAttribute("data-mode", "preview");

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
      matches = false;
      notify();
      expect(grid).toHaveAttribute("data-mode", "split");

      // Manual selection while narrow persists when widening back
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
      matches = true;
      notify();
      expect(grid).toHaveAttribute("data-mode", "preview");

      fireEvent.click(screen.getByRole("button", { name: /^editor$/i }));
      expect(grid).toHaveAttribute("data-mode", "editor");

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
      matches = false;
      notify();
      expect(grid).toHaveAttribute("data-mode", "editor");
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    }
  });

  it("shows server usage before converting and uploads only after explicit approval", async () => {
    const show = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: show, configurable: true });
    try {
      const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ markdown: "# Converted PDF" }) });
      vi.stubGlobal("fetch", fetcher);
      const { container } = renderWorkbench();
      fireEvent.click(screen.getByRole("button", { name: /^raw$/i }));
      const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
      const file = new File(["test"], "notes.pdf", { type: "application/pdf" });
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByRole("dialog")).toHaveTextContent(/server will receive.*notes.pdf/i);
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(fetcher).not.toHaveBeenCalled();
      fireEvent.change(input, { target: { files: [file] } });
      fireEvent.click(screen.getByRole("button", { name: "Upload and convert" }));
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(fetcher).toHaveBeenCalledWith("/api/convert", expect.objectContaining({ method: "POST" }));
      await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("# Converted PDF"));
    } finally {
      if (showModal) Object.defineProperty(HTMLDialogElement.prototype, "showModal", showModal);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    }
  });
});
