import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { ShareReaderView } from "@/components/share/share-reader-view";
import { NewTabDialog } from "@/components/workspace/new-tab-dialog";
import { ShareLinkDialog } from "@/components/workspace/share-link-dialog";
import { getMessages } from "@/lib/i18n/messages";

afterEach(() => {
  cleanup();
  document.head.querySelector('link[data-markdownviewer-katex="true"]')?.remove();
  delete document.documentElement.dataset.theme;
});

describe("critic regression probes", () => {
  it("handles MarkdownRenderer transitions between non-math, math, and rapid switches cleanly", async () => {
    const { container, rerender } = render(<MarkdownRenderer markdown="Plain paragraph with $100 single price." />);
    expect(document.head.querySelector('link[data-markdownviewer-katex="true"]')).toBeNull();
    expect(container.querySelector(".katex")).toBeNull();

    // Rapid switch: math -> non-math -> different math
    rerender(<MarkdownRenderer markdown="Inline $x^2$" />);
    rerender(<MarkdownRenderer markdown="Back to plain text" />);
    expect(container.querySelector(".katex")).toBeNull();

    rerender(<MarkdownRenderer markdown="Updated math $y^3 + 1$" />);
    await waitFor(() => {
      expect(container.querySelector(".katex")).not.toBeNull();
    });
    expect(document.head.querySelector('link[data-markdownviewer-katex="true"]')).toHaveAttribute(
      "href",
      "/katex/katex.min.css"
    );

    // Switch back to non-math removes rendered katex nodes cleanly
    rerender(<MarkdownRenderer markdown="No math here" />);
    expect(container.querySelector(".katex")).toBeNull();
  });

  it("keeps focus inside ShareLinkDialog when parent re-renders with a new onClose callback and restores focus on close", () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Share";
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender, unmount } = render(
      <ShareLinkDialog
        closeShortcutTitle="Close (Esc)"
        locale="en"
        onClose={() => undefined}
        onCopy={() => undefined}
        onProIntent={() => undefined}
        shareCopyState="idle"
        shareUrl="https://markdownviewer.run/share/demo"
      />
    );

    const dialog = screen.getByRole("dialog", { name: "Share link" });
    const headerClose = within(dialog).getByRole("button", { name: "Close share link" });
    headerClose.focus();
    expect(document.activeElement).toBe(headerClose);

    // Parent re-renders (e.g. shareCopyState transitions idle -> copied with a fresh inline onClose arrow fn)
    rerender(
      <ShareLinkDialog
        closeShortcutTitle="Close (Esc)"
        locale="en"
        onClose={() => undefined}
        onCopy={() => undefined}
        onProIntent={() => undefined}
        shareCopyState="copied"
        shareUrl="https://markdownviewer.run/share/demo"
      />
    );

    // Focus must NOT be stolen back to the Copy button or bounced to trigger!
    expect(document.activeElement).toBe(headerClose);

    unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("keeps focus on re-render and restores the NewTabDialog trigger on cancellation", () => {
    const messages = getMessages("en").workspace;
    const closeFirst = vi.fn();
    const closeLatest = vi.fn();
    const trigger = document.createElement("button");
    trigger.textContent = "New tab";
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender, unmount } = render(
      <NewTabDialog
        closeShortcutTitle="Close"
        fileShortcutTitle="File"
        folderShortcutTitle="Folder"
        locale="en"
        messages={messages}
        newTabShortcutTitle="New"
        onBlank={() => undefined}
        onClose={closeFirst}
        onFile={() => undefined}
        onFolder={() => undefined}
        onPaste={() => undefined}
        onUrl={async () => true}
        error=""
        showFolder
        pasteShortcutTitle="Paste"
      />
    );

    expect(screen.getByRole("button", { name: messages.toolbar.paste })).toHaveFocus();
    expect(screen.getByRole("button", { name: messages.toolbar.openFolder })).toBeInTheDocument();
    const blankBtn = screen.getByRole("button", { name: messages.toolbar.blank });
    blankBtn.focus();
    expect(document.activeElement).toBe(blankBtn);

    rerender(
      <NewTabDialog
        closeShortcutTitle="Close"
        fileShortcutTitle="File"
        folderShortcutTitle="Folder"
        locale="en"
        messages={messages}
        newTabShortcutTitle="New"
        onBlank={() => undefined}
        onClose={closeLatest}
        onFile={() => undefined}
        onFolder={() => undefined}
        onPaste={() => undefined}
        onUrl={async () => true}
        error=""
        showFolder
        pasteShortcutTitle="Paste"
      />
    );

    expect(document.activeElement).toBe(blankBtn);
    fireEvent.keyDown(blankBtn, { key: "Escape" });
    expect(closeFirst).not.toHaveBeenCalled();
    expect(closeLatest).toHaveBeenCalledTimes(1);
    unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("closes only the ImmersiveReaderOverlay TOC on first Escape instead of closing the whole immersive reader", async () => {
    const user = userEvent.setup();
    const t = getMessages("en");

    render(
      <ShareReaderView
        documentTitle="Sample Doc"
        editCopyHref="/workspace?share=demo&shareAction=copy"
        locale="en"
        markdown={"# Heading One\n\n## Heading Two\n\nBody text."}
        openWorkspaceHref="/workspace?share=demo&shareAction=open"
        shareId="demo"
        shareMessages={t.share}
        useTemplateHref="/workspace?share=demo&shareAction=template"
        workspaceMessages={t.workspace}
      />
    );

    await user.click(screen.getAllByRole("button", { name: /immersive reading/i })[0]);

    const dialog = await screen.findByRole("dialog", { name: /immersive reading/i }, { timeout: 5000 });
    const tocTrigger = within(dialog).getByRole("button", { name: t.workspace.preview.contents });
    await user.click(tocTrigger);
    expect(tocTrigger).toHaveAttribute("aria-expanded", "true");

    // First Escape should close only the TOC inside ImmersiveReaderOverlay, keeping the overlay open
    fireEvent.keyDown(window, { key: "Escape", code: "Escape" });

    expect(screen.getByRole("dialog", { name: /immersive reading/i })).toBeInTheDocument();
    expect(tocTrigger).toHaveAttribute("aria-expanded", "false");
  });

  it("retains layout & table border base rules for .markdown-body--compact in app/globals.css", () => {
    const globalsCss = readFileSync("app/globals.css", "utf8");

    expect(globalsCss).toMatch(/\.markdown-body--compact\s*\{[^}]*display:\s*grid/s);
    expect(globalsCss).toMatch(/\.markdown-body--compact\s+table\s*\{[^}]*border-collapse:\s*collapse/s);
    expect(globalsCss).toMatch(/\.markdown-body--compact\s+th,\s*\.markdown-body--compact\s+td\s*\{[^}]*border:\s*1px\s+solid/s);
  });
});
