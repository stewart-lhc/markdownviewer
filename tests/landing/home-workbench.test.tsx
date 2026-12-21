import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

describe("home workbench", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends both workspace actions the same draft without replacing the saved session", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    const old = JSON.stringify({ version: 1, activeTabId: "1", tabs: [{ id: "1", markdown: "# Prior" }] });
    localStorage.setItem(workspaceTabsStorageKey, old);
    renderWorkbench();
    const markdown = "# Today's notes\n\nA new draft.";
    fireEvent.change(screen.getByLabelText(/markdown source editor/i), { target: { value: markdown } });
    const actions = screen.getAllByRole("button", { name: "Edit in Workspace" });
    expect(actions).toHaveLength(2);
    for (const action of actions) {
      localStorage.removeItem(pendingWorkspaceImportKey);
      fireEvent.click(action);
      expect(JSON.parse(localStorage.getItem(pendingWorkspaceImportKey) ?? "{}"))
        .toMatchObject({ markdown, sourceInput: "" });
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
    const editor = screen.getByLabelText(/markdown source editor/i);
    fireEvent.change(editor, { target: { value: "Leave my draft alone" } });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota", "QuotaExceededError");
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Edit in Workspace" })[0]);
    expect(assign).not.toHaveBeenCalled();
    expect(screen.getByText(/could not save this draft locally/i)).toBeVisible();
    expect(editor).toHaveValue("Leave my draft alone");
  });

  it("starts on preview on small screens and preserves a Chinese draft across sample changes", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    renderWorkbench("zh-CN");
    expect(screen.getByRole("button", { name: "预览" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("textbox", { name: "Markdown 源码编辑器" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "编辑" }));
    const editor = screen.getByLabelText("Markdown 源码编辑器");
    fireEvent.change(editor, { target: { value: "一行" } });
    expect(screen.getByText("我的草稿 · 2 字符 · 1 行")).toBeVisible();
    fireEvent.change(editor, { target: { value: "一行\n两行🌟" } });
    expect(screen.getByText("我的草稿 · 5 字符 · 2 行")).toBeVisible();
    fireEvent.change(screen.getByLabelText("选择示例"), { target: { value: "gfm" } });
    expect((editor as HTMLTextAreaElement).value).toContain("发布检查清单");
    fireEvent.click(screen.getByRole("button", { name: "恢复上一份草稿" }));
    expect(editor).toHaveValue("一行\n两行🌟");
  });

  it("opens an editor for manual paste when access is denied and keeps existing text", async () => {
    const readText = vi.fn().mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    vi.stubGlobal("navigator", { ...navigator, clipboard: { readText } });
    renderWorkbench();
    const paste = screen.getByRole("button", { name: "Paste" });
    fireEvent.click(paste);
    expect(await screen.findByText(/paste directly into the editor/i)).toBeVisible();
    const editor = screen.getByLabelText(/markdown source editor/i);
    expect(editor).toHaveValue("");
    fireEvent.change(editor, { target: { value: "Keep this" } });
    fireEvent.click(paste);
    expect(await screen.findByText(/paste directly into the editor/i)).toBeVisible();
    expect(editor).toHaveValue("Keep this");
  });

  it("shows server usage before converting and uploads only after explicit approval", async () => {
    const show = vi.fn(function (this: HTMLDialogElement) { this.open = true; });
    const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: show, configurable: true });
    try {
      const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ markdown: "# Converted PDF" }) });
      vi.stubGlobal("fetch", fetcher);
      const { container } = renderWorkbench();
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
      await waitFor(() => expect(screen.getByLabelText(/markdown source editor/i)).toHaveValue("# Converted PDF"));
    } finally {
      if (showModal) Object.defineProperty(HTMLDialogElement.prototype, "showModal", showModal);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    }
  });
});
