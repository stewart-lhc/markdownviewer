import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorkspaceToolbar } from "@/components/workspace/workspace-toolbar";
import { getMessages } from "@/lib/i18n/messages";

describe("WorkspaceToolbar", () => {
  it("keeps the overflow menu as an icon-only control with an accessible label", () => {
    render(
      <WorkspaceToolbar
        activeImportMode="paste"
        messages={getMessages("en").workspace.toolbar}
        mode="split"
        sourceValue=""
        onActiveImportModeChange={vi.fn()}
        onConvertFile={vi.fn()}
        onExportHtml={vi.fn()}
        onExportPdf={vi.fn()}
        onFileImport={vi.fn()}
        onModeChange={vi.fn()}
        onOpenFolder={vi.fn()}
        onParseSource={vi.fn()}
        onPasteIntoEditor={vi.fn()}
        onSaveToDisk={vi.fn()}
        onSourceChange={vi.fn()}
      />
    );

    const overflowButton = screen.getByRole("button", { name: /^more$/i });
    const directText = Array.from(overflowButton.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent?.trim() ?? "")
      .join("");

    expect(overflowButton).toHaveClass("toolbar-button--overflow");
    expect(directText).toBe("");
    expect(overflowButton.firstElementChild?.tagName.toLowerCase()).toBe("svg");
    expect(overflowButton.querySelector("svg")).not.toBeNull();
    expect(overflowButton.querySelector(".sr-only")).toHaveTextContent("More");
  });

  it("renders workspace mode controls as centered icon-only buttons", () => {
    render(
      <WorkspaceToolbar
        activeImportMode="paste"
        messages={getMessages("en").workspace.toolbar}
        mode="split"
        sourceValue=""
        onActiveImportModeChange={vi.fn()}
        onConvertFile={vi.fn()}
        onExportHtml={vi.fn()}
        onExportPdf={vi.fn()}
        onFileImport={vi.fn()}
        onModeChange={vi.fn()}
        onOpenFolder={vi.fn()}
        onParseSource={vi.fn()}
        onPasteIntoEditor={vi.fn()}
        onSaveToDisk={vi.fn()}
        onSourceChange={vi.fn()}
      />
    );

    for (const label of ["Preview", "Split", "Editor"]) {
      const modeButton = screen.getByRole("button", { name: label });
      const directText = Array.from(modeButton.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim() ?? "")
        .join("");

      expect(modeButton).toHaveClass("toolbar-mode-button");
      expect(directText).toBe("");
      expect(modeButton.querySelector(".toolbar-mode-icon svg")).not.toBeNull();
      expect(modeButton.querySelector(".sr-only")).toHaveTextContent(label);
    }
  });

  it("opens the current URL input value even before parent state rerenders", () => {
    const onParseSource = vi.fn();
    const pastedUrl = "https://github.com/BuilderPulse/BuilderPulse/blob/main/zh%2F2026%2F2026-06-09.md";

    render(
      <WorkspaceToolbar
        activeImportMode="url"
        messages={getMessages("en").workspace.toolbar}
        mode="split"
        sourceValue=""
        onActiveImportModeChange={vi.fn()}
        onConvertFile={vi.fn()}
        onExportHtml={vi.fn()}
        onExportPdf={vi.fn()}
        onFileImport={vi.fn()}
        onModeChange={vi.fn()}
        onOpenFolder={vi.fn()}
        onParseSource={onParseSource}
        onPasteIntoEditor={vi.fn()}
        onSaveToDisk={vi.fn()}
        onSourceChange={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText(/markdown source url/i), {
      target: { value: pastedUrl }
    });
    fireEvent.click(screen.getByRole("button", { name: /^open$/i }));

    expect(onParseSource).toHaveBeenCalledWith(pastedUrl);
  });
});
