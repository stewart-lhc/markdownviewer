import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NewTabDialog } from "@/components/workspace/new-tab-dialog";
import { WorkspaceToolbar } from "@/components/workspace/workspace-toolbar";
import { getMessages } from "@/lib/i18n/messages";

const messages = getMessages("en").workspace;

function renderToolbar({ compact = false, folderFile = false } = {}) {
  const actions = {
    onExportHtml: vi.fn(),
    onExportPdf: vi.fn(),
    onShare: vi.fn(),
    onModeChange: vi.fn(),
    onSaveToDisk: vi.fn()
  };
  render(
    <WorkspaceToolbar
      {...actions}
      compact={compact}
      folderFile={folderFile}
      messages={messages.toolbar}
      mode={compact ? "preview" : "split"}
      titleFor={label => label}
      zh={false}
    />
  );
  return actions;
}

describe("WorkspaceToolbar", () => {
  it("shows an explicit Export trigger and returns keyboard focus after navigation or Escape", async () => {
    const user = userEvent.setup();
    const actions = renderToolbar();
    const trigger = screen.getByRole("button", { name: "Export" });
    expect(trigger).toHaveTextContent("Export");
    expect(trigger.querySelector("svg")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    const menu = screen.getByRole("menu", { name: "Export" });
    const html = within(menu).getByRole("menuitem", { name: "Export HTML" });
    const pdf = within(menu).getByRole("menuitem", { name: "Export PDF" });
    expect(html).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(pdf).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(html).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(pdf).toHaveFocus();
    await user.keyboard("{Home}");
    expect(html).toHaveFocus();
    await user.keyboard("{End}");
    expect(pdf).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(actions.onExportPdf).not.toHaveBeenCalled();
    await user.keyboard("{Enter}{Enter}");
    expect(actions.onExportHtml).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Export PDF" }));
    expect(actions.onExportPdf).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("shows labeled mode buttons, the selected view and a direct Markdown download", () => {
    const actions = renderToolbar();
    const modes = screen.getByRole("group", { name: "View" });
    for (const label of ["Editor", "Split", "Preview"]) {
      const modeButton = within(modes).getByRole("button", { name: label });
      expect(modeButton).toHaveTextContent(label);
      expect(modeButton.querySelector("svg")).toBeInTheDocument();
      expect(modeButton).toHaveAttribute("aria-pressed", String(label === "Split"));
      fireEvent.click(modeButton);
      expect(actions.onModeChange).toHaveBeenLastCalledWith(label.toLowerCase());
    }
    fireEvent.click(screen.getByRole("button", { name: "Download Markdown" }));
    expect(actions.onSaveToDisk).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: messages.toolbar.shareLink }));
    expect(actions.onShare).toHaveBeenCalledTimes(1);
  });

  it("keeps save and both single-pane modes on a compact folder document", () => {
    const actions = renderToolbar({ compact: true, folderFile: true });
    expect(screen.queryByRole("button", { name: "Split" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Editor" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Download Markdown" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: messages.toolbar.saveToDisk }));
    expect(actions.onSaveToDisk).toHaveBeenCalledTimes(1);
  });
});

describe("NewTabDialog URL import", () => {
  it("keeps a failed address for correction and submits the current value with both Enter and Open", async () => {
    const user = userEvent.setup();
    const onUrl = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const onClose = vi.fn();
    const pastedUrl = "https://github.com/BuilderPulse/BuilderPulse/blob/main/zh%2F2026%2F2026-06-09.md";
    render(
      <NewTabDialog
        closeShortcutTitle="Close"
        error="Please enter a public URL"
        fileShortcutTitle="File"
        folderShortcutTitle="Folder"
        locale="en"
        messages={messages}
        newTabShortcutTitle="New"
        onBlank={vi.fn()}
        onClose={onClose}
        onFile={vi.fn()}
        onFolder={vi.fn()}
        onPaste={vi.fn()}
        onUrl={onUrl}
        pasteShortcutTitle="Paste"
        showFolder={false}
      />
    );
    const url = screen.getByLabelText(/markdown source url/i);
    expect(url).toHaveValue("");
    expect(screen.getByText(/fetched by the server/i)).toBeVisible();
    expect(screen.queryByRole("button", { name: messages.toolbar.openFolder })).not.toBeInTheDocument();
    await user.type(url, "My notes.md");
    expect(onUrl).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(onUrl).toHaveBeenCalledWith("My notes.md");
    expect(await screen.findByRole("alert")).toHaveTextContent("Please enter a public URL");
    expect(onClose).not.toHaveBeenCalled();
    expect(url).toHaveValue("My notes.md");
    fireEvent.change(url, { target: { value: pastedUrl } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(onUrl).toHaveBeenLastCalledWith(pastedUrl);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
