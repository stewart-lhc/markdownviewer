import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SourcePanel, type EditorPresentationMode } from "@/components/workspace/source-panel";
import { enMessages } from "@/lib/i18n/messages-en";
import { getBoundStackeditEditor } from "@/lib/workspace/stackedit-cledit";

const messages = enMessages.workspace.editor;
const suffix = "\n\n## Next\n\n最后一句。\n";

function TestPanel({ initial, mode = "rich" }: { initial: string; mode?: EditorPresentationMode }) {
  const [markdown, setMarkdown] = useState(initial);
  const [view, setView] = useState(mode);
  return (
    <SourcePanel
      autoFocus
      visible
      editorPresentationMode={view}
      markdown={markdown}
      messages={messages}
      onEditorPresentationModeChange={setView}
      onMarkdownChange={setMarkdown}
    />
  );
}

async function richSurface() {
  const surface = screen.getByTestId("editor-rich-surface");
  await waitFor(() => expect(getBoundStackeditEditor(surface)).not.toBeNull());
  const editor = getBoundStackeditEditor(surface)!;
  expect(surface).toHaveFocus();
  return { editor, surface };
}

function ctrl(surface: HTMLElement, key: string) {
  return act(async () => {
    fireEvent.keyDown(surface, { key, ctrlKey: true, code: "Key" + key.toUpperCase() });
  });
}

// jsdom does not type into contenteditable. Edit the browser's actual range,
// leaving selection mapping, syntax highlighting and undo to the real editor.
async function typeText(surface: HTMLElement, data: string) {
  await act(async () => {
    const selection = window.getSelection()!;
    const range = selection.getRangeAt(0);
    expect(surface.contains(range.commonAncestorContainer)).toBe(true);
    surface.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertText", bubbles: true, data }));
    range.deleteContents();
    const node = document.createTextNode(data);
    range.insertNode(node);
    selection.collapse(node, data.length);
    fireEvent.input(surface, { inputType: "insertText", data });
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  window.getSelection()?.removeAllRanges();
});

describe("SourcePanel editing", () => {
  it.each([6, 7])("keeps link insertion and typing separate in history at offset %i", async (offset) => {
    const initial = "BEFORE AFTER" + suffix;
    const link = (text: string) => initial.slice(0, offset) + "[" + text + "](https://example.com)" + initial.slice(offset) + "\n";
    render(<TestPanel initial={initial} />);
    const { surface, editor } = await richSurface();
    editor.selectionMgr.setSelectionStartEnd(offset, offset);
    // Reuse the same editor to catch stale offsets after repeated re-highlighting.
    for (let cycle = 0; cycle < 10; cycle++) {
      await ctrl(surface, "k");
      expect(editor.getContent()).toBe(link("link text"));
      expect(window.getSelection()?.toString()).toBe("link text");
      await typeText(surface, "x");
      expect(editor.getContent()).toBe(link("x"));
      await ctrl(surface, "z");
      expect(editor.getContent()).toBe(link("link text"));
      expect(window.getSelection()?.toString()).toBe("link text");
      await ctrl(surface, "z");
      expect(editor.getContent()).toBe(initial + "\n");
      expect(editor.selectionMgr.selectionStart).toBe(offset);
      expect(editor.selectionMgr.selectionEnd).toBe(offset);
      await ctrl(surface, "y");
      expect(editor.getContent()).toBe(link("link text"));
      expect(window.getSelection()?.toString()).toBe("link text");
      await ctrl(surface, "y");
      expect(editor.getContent()).toBe(link("x"));
      await ctrl(surface, "z");
      await ctrl(surface, "z");
    }
  });

  it.each([
    ["BEFORE ", "AFTER", "bold", "button"],
    ["中文🙂", "后文", "bold", "shortcut"],
    ["", "行首", "link", "button"],
    ["行尾", "", "link", "shortcut"]
  ])("only replaces the %s|%s %s placeholder via %s", async (before, after, action, method) => {
    render(<TestPanel initial={before + after + suffix} />);
    const { surface, editor } = await richSurface();
    editor.selectionMgr.setSelectionStartEnd(before.length, before.length);
    const bold = action === "bold";
    if (method === "shortcut") await ctrl(surface, bold ? "b" : "k");
    else await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: bold ? messages.actions.bold : messages.actions.link }));
    });
    expect(window.getSelection()?.toString()).toBe(action + " text");
    await typeText(surface, "x");
    expect(editor.getContent()).toBe(before + (bold ? "**x**" : "[x](https://example.com)") + after + suffix + "\n");
  });

  it("retains the second paragraph, focus, selected word and final LF across Raw and Rich", async () => {
    const initial = "第一段\n\nSecond paragraph" + suffix;
    const start = initial.indexOf("paragraph");
    const end = start + "paragraph".length;
    render(<TestPanel initial={initial} />);
    const first = await richSurface();
    first.editor.selectionMgr.setSelectionStartEnd(start, end);
    fireEvent.click(screen.getByRole("button", { name: messages.raw }));
    const raw = screen.getByRole<HTMLTextAreaElement>("textbox");
    expect(raw).toHaveFocus();
    expect(raw.value).toBe(initial);
    expect([raw.selectionStart, raw.selectionEnd]).toEqual([start, end]);
    raw.setSelectionRange(start, end, "backward");
    fireEvent.click(screen.getByRole("button", { name: messages.rich }));
    const { editor, surface } = await richSurface();
    expect(window.getSelection()?.toString()).toBe("paragraph");
    await ctrl(surface, "b");
    expect(editor.getContent()).toBe(initial.replace("paragraph", "**paragraph**") + "\n");
    expect(window.getSelection()?.toString()).toBe("paragraph");
    await typeText(surface, "x");
    expect(editor.getContent()).toBe(initial.replace("paragraph", "**x**") + "\n");
  });

  it("puts only the link label in the Raw selection", async () => {
    render(<TestPanel initial={"BEFORE AFTER" + suffix} mode="raw" />);
    const raw = screen.getByRole<HTMLTextAreaElement>("textbox");
    raw.setSelectionRange(7, 7);
    await ctrl(raw, "k");
    await waitFor(() => expect(raw.value.slice(raw.selectionStart, raw.selectionEnd)).toBe("link text"));
    raw.setRangeText("x");
    expect(raw.value).toBe("BEFORE [x](https://example.com)AFTER" + suffix);
  });

  it("uses a single undoable Raw insert command confined to the selected word when available", async () => {
    render(<TestPanel initial={"BEFORE AFTER" + suffix} mode="raw" />);
    const raw = screen.getByRole<HTMLTextAreaElement>("textbox");
    raw.setSelectionRange(7, 12);
    let selection: number[] = [];
    const exec = vi.fn((_command: string, _ui: boolean, text: string) => {
      selection = [raw.selectionStart, raw.selectionEnd];
      raw.setRangeText(text);
      fireEvent.input(raw, { inputType: "insertText", data: text });
      return true;
    });
    const previous = Object.getOwnPropertyDescriptor(document, "execCommand");
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    try {
      await ctrl(raw, "k");
      expect(exec).toHaveBeenCalledExactlyOnceWith("insertText", false, "[AFTER](https://example.com)");
      expect(selection).toEqual([7, 12]);
      expect(raw.value).toBe("BEFORE [AFTER](https://example.com)" + suffix);
      expect(raw.value.slice(raw.selectionStart, raw.selectionEnd)).toBe("AFTER");
      expect(fireEvent.keyDown(raw, { ctrlKey: true, key: "z", code: "KeyZ" })).toBe(true);
    } finally {
      if (previous) Object.defineProperty(document, "execCommand", previous);
      else Reflect.deleteProperty(document, "execCommand");
    }
  });

  it("focuses an empty document without treating its placeholder as content", async () => {
    render(<TestPanel initial="" />);
    const { surface, editor } = await richSurface();
    expect(surface).toHaveAttribute("data-placeholder", messages.placeholder);
    await typeText(surface, "开始写作");
    expect(editor.getContent()).toBe("开始写作\n");
    expect(surface).not.toHaveAttribute("data-placeholder");
  });

  it("keeps the caret in the correct repeated section of a long document", async () => {
    const before = "BEFORE AFTER\n\n".repeat(200) + "BEFORE ";
    const after = "AFTER\n\n" + "BEFORE AFTER\n\n".repeat(200);
    render(<TestPanel initial={before + after} />);
    const { surface, editor } = await richSurface();
    editor.selectionMgr.setSelectionStartEnd(before.length, before.length);
    await ctrl(surface, "b");
    expect(window.getSelection()?.toString()).toBe("bold text");
    await typeText(surface, "x");
    expect(editor.getContent()).toBe(before + "**x**" + after + "\n");
    await ctrl(surface, "z");
    await ctrl(surface, "z");
    expect(editor.getContent()).toBe(before + after + "\n");
    expect(editor.selectionMgr.selectionEnd).toBe(before.length);
  });

  it("retains the theme's active colors on hover and focus and lets the menu escape toolbar clipping", () => {
    const css = readFileSync("components/workspace/editor-fixes.css", "utf8");
    const rule = css.match(/\.editor-mode-button\[data-active="true"\]:is\(:hover, :focus-visible\)\s*\{([^}]+)\}/)?.[1];
    expect(rule).toContain("background: var(--toolbar-button-active-bg)");
    expect(rule).toContain("color: var(--toolbar-button-active-ink)");
    expect(css).toMatch(/\.workspace-editor-toolbar\s*\{[^}]*overflow: visible/);
    expect(css).toMatch(/@media \(max-width: 720px\)\s*\{\s*\.workspace-pane--editor \.editor-tools-menu\s*\{[^}]*position: fixed/);
  });

  it.each([360, 390, 720])("exposes common actions and a keyboard-accessible format menu at %ipx", async (width) => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
      return this.classList.contains("workspace-editor-toolbar") ? width - 140 : width;
    });
    render(<TestPanel initial="first second" />);
    const { surface, editor } = await richSurface();
    const toolbar = within(screen.getByRole("toolbar"));
    const { bold, heading, link, bulletList } = messages.actions;
    for (const name of [bold, heading, link, bulletList]) {
      expect(toolbar.getByRole("button", { name })).toBeVisible();
    }
    const trigger = toolbar.getByRole("button", { name: messages.moreTools });
    // The browser may move focus to the menu before the next selectionchange frame.
    const text = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT).nextNode()!;
    window.getSelection()!.setBaseAndExtent(text, 6, text, 12);
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    const options = toolbar.getAllByRole("menuitem");
    expect(options).toHaveLength(8);
    expect(options[0]).toHaveFocus();
    fireEvent.keyDown(options[0], { key: "ArrowDown" });
    expect(options[1]).toHaveFocus();
    fireEvent.keyDown(options[1], { key: "Escape" });
    expect(trigger).toHaveFocus();
    expect(toolbar.queryByRole("menu")).not.toBeInTheDocument();
    fireEvent.click(trigger);
    fireEvent.click(toolbar.getByRole("menuitem", { name: new RegExp(messages.actions.italic) }));
    expect(editor.getContent()).toBe("first *second*\n");
    expect(surface).toHaveFocus();
    expect(toolbar.queryByRole("menu")).not.toBeInTheDocument();
  });
});
