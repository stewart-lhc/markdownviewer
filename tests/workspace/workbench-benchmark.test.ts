import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { ImmersiveReaderOverlay } from "@/components/workspace/immersive-reader-overlay";
import { OutlinePanel } from "@/components/workspace/outline-panel";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { getMessages } from "@/lib/i18n/messages";
import { commonTextEdges } from "@/lib/markdown/text-change";
import {
  buildPreviewSourcePositionTargets,
  findPreviewSourcePositionTarget,
  getPreviewSourceScope
} from "@/lib/workspace/workspace-tabs";
import {
  canEditStackeditSectionInPlace,
  getBoundStackeditEditor,
  getStackeditEditorFactory,
  parseStackeditSections
} from "@/lib/workspace/stackedit-cledit";

function buildUnheadedProse(lineCount = 420) {
  const lines: string[] = [];
  for (let i = 0; i < lineCount; i += 1) {
    lines.push(
      i % 3 === 0
        ? `- List item ${i + 1}: bounded editor section splitting keeps highlighting fast.`
        : `Prose line ${i + 1}: long unheaded Markdown sections must stay bounded across edits.`
    );
    if (i % 4 === 3) {
      lines.push("");
    }
  }
  return `${lines.join("\n")}\n`;
}

function buildMultiSectionDocument(sectionCount = 40) {
  const lines = ["# Heavy Incremental Preview Probe", ""];
  for (let i = 1; i <= sectionCount; i += 1) {
    lines.push(
      `## Section ${i}`,
      "",
      `Paragraph ${i} with target marker ${i === 20 ? "EDIT_PROBE_TARGET" : "steady-content"}.`,
      "",
      "```ts",
      `export const sectionValue${i} = ${i};`,
      "```",
      ""
    );
  }
  return lines.join("\n");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("workbench benchmark invariants (worktree-free)", () => {
  it("finds exact non-overlapping edit boundaries across long repeated and Unicode ranges", () => {
    const prefix = "文😀".repeat(5000);
    const suffix = "x".repeat(8192);
    expect(commonTextEdges(prefix + suffix, prefix + "编辑" + suffix)).toEqual({
      prefix: prefix.length,
      suffix: suffix.length
    });
    expect(commonTextEdges(suffix, suffix.slice(1))).toEqual({ prefix: suffix.length - 1, suffix: 0 });
    expect(commonTextEdges("", "abc")).toEqual({ prefix: 0, suffix: 0 });
  });

  it("keeps later sections mounted and maps their shifted lines after inserting a heading", () => {
    const doc = buildMultiSectionDocument();
    const { container, rerender } = render(createElement(MarkdownRenderer, { markdown: doc }));
    const lastHeading = container.querySelector("#section-40");
    const next = doc.replace("## Section 2\n", "## Inserted\n\nBody\n\n## Section 2\n");
    rerender(createElement(MarkdownRenderer, { markdown: next }));

    const line = next.split("\n").indexOf("## Section 40") + 1;
    const scope = getPreviewSourceScope(container, line);
    expect(scope).not.toBe(container);
    expect(scope.querySelector("#section-40")).toBe(lastHeading);
    const targets = buildPreviewSourcePositionTargets(scope);
    expect(targets.length).toBeLessThan(10);
    expect(findPreviewSourcePositionTarget(targets, line)?.element).toBe(lastHeading);
    expect(findPreviewSourcePositionTarget(targets, line + 2)?.element.tagName).toBe("P");
  });

  async function createPlainTextEditor() {
    const createEditor = await getStackeditEditorFactory();
    const surface = document.createElement("div");
    // jsdom does not reflect the plaintext-only attribute.
    Object.defineProperty(surface, "contentEditable", {
      get: () => surface.getAttribute("contenteditable"),
      set: (value: string) => surface.setAttribute("contenteditable", value)
    });
    document.body.append(surface);
    // Exercise Chromium's legacy BR conversion path even under jsdom.
    const { Utils } = createEditor as typeof createEditor & { Utils: { isWebkit: boolean } };
    const original = Utils.isWebkit;
    try {
      Utils.isWebkit = true;
      return { surface, editor: createEditor(surface, surface, true) };
    } finally {
      Utils.isWebkit = original;
    }
  }

  it("keeps the caret after the new character when replacing a multi-block selection and typing at the end", async () => {
    const { surface, editor } = await createPlainTextEditor();
    try {
      editor.init({
        content: "# Start\n\n# End\n",
        sectionHighlighter: ({ text }) => text,
        sectionParser: parseStackeditSections
      });
      surface.focus();
      const [first, last] = surface.querySelectorAll(".cledit-section");
      await act(async () => {
        first.replaceChildren(document.createElement("br"));
        last.textContent = "P\n";
        window.getSelection()!.collapse(last.firstChild, 1);
      });
      expect(editor.getContent()).toBe("P\n");
      const text = surface.querySelector(".cledit-section")!.firstChild as Text;
      await act(async () => {
        text.insertData(1, "a");
        window.getSelection()!.collapse(text, 2);
      });
      expect(editor.getContent()).toBe("Pa\n");
      expect(editor.selectionMgr.selectionStart).toBe(2);
      expect(editor.selectionMgr.selectionEnd).toBe(2);
    } finally {
      surface.remove();
      window.dispatchEvent(new MouseEvent("mouseup"));
    }
  });

  it("uses native line breaks and edits a single section without rescanning the document", async () => {
    const { surface, editor } = await createPlainTextEditor();
    const parse = vi.fn(parseStackeditSections);
    const content = "# First\n\n# Middle\n\nTask\n\n# Last\n";
    try {
      editor.init({
        content,
        sectionHighlighter: ({ text }) => text,
        sectionParser: parse,
        canEditSectionInPlace: canEditStackeditSectionInPlace
      });
      expect(surface.contentEditable).toBe("plaintext-only");
      expect(surface.querySelector(".lf")).toBeNull();
      expect(surface.textContent).toBe(content);
      const node = surface.querySelectorAll(".cledit-section")[1].firstChild as Text;
      const offset = node.data.indexOf("Task") + 2;
      await act(async () => { node.insertData(offset, "中文"); });
      await act(async () => { node.insertData(offset + 2, "ABC"); });
      expect(parse).toHaveBeenCalledTimes(1);
      expect(editor.getContent()).toBe(content.replace("Task", "Ta中文ABCsk"));
      await act(async () => { node.insertData(offset, "\n\n# "); });
      expect(parse).toHaveBeenCalledTimes(2);
      expect(surface.querySelectorAll(".cledit-section")).toHaveLength(4);
      expect(editor.getContent()).toBe(content.replace("Task", "Ta\n\n# 中文ABCsk"));
    } finally {
      surface.remove();
      window.dispatchEvent(new MouseEvent("mouseup"));
    }
  });

  it("rechecks block boundaries when edits affect delimiters or section size limits", () => {
    expect(canEditStackeditSectionInPlace("word\n", "# word\n")).toBe(false);
    expect(canEditStackeditSectionInPlace("abcd\n", "ab\ncd\n")).toBe(false);
    expect(canEditStackeditSectionInPlace("a".repeat(1278) + "\n", "a".repeat(1279) + "\n")).toBe(false);
  });

  it("keeps the edited text node for native typing and re-highlights when syntax changes", async () => {
    render(createElement(WorkspaceShell, { markdown: "Plain text", sourceInput: "" }));
    const surface = screen.getByTestId("editor-rich-surface");
    await waitFor(() => expect(getBoundStackeditEditor(surface)).not.toBeNull());
    const node = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT).nextNode() as Text;
    expect(node.data).toContain("Plain");
    await act(async () => {
      node.insertData(3, "中文");
    });
    expect(node.isConnected).toBe(true);
    expect(getBoundStackeditEditor(surface)?.getContent()).toBe("Pla中文in text\n");
    await act(async () => {
      node.insertData(0, "# ");
    });
    expect(surface.querySelector(".md-token--heading-text")).toHaveTextContent("Pla中文in text");
    expect(screen.getByTestId("preview-panel").querySelector("h1")).toHaveTextContent("Pla中文in text");
  });

  it("saves the latest edit immediately while a cross-reference preview is pending", async () => {
    const body = "\n\n" + "Plain words. ".repeat(200) + "\n\nReference[^1].\n\n[^1]: Note";
    render(createElement(WorkspaceShell, {
      initialEditorPresentationMode: "raw",
      markdown: "# Original" + body,
      sourceInput: ""
    }));
    const source = screen.getByTestId("source-panel").querySelector("textarea")!;
    const latest = "# Latest" + body;
    fireEvent.change(source, { target: { value: "# Draft" + body } });
    fireEvent.change(source, { target: { value: latest } });
    window.dispatchEvent(new Event("pagehide"));
    expect(window.localStorage.getItem("markdownviewer.workspace.current")).toBe(latest);
    await waitFor(() => expect(screen.getByTestId("preview-panel").querySelector("h1")).toHaveTextContent("Latest"));
    expect(screen.getByTestId("preview-panel").querySelector("[data-footnotes]")).toHaveTextContent("Note");
  });

  it("refreshes a large preview during continuous input and flushes the final edit after a pause", () => {
    const body = "\n\n" + "Plain words ".repeat(5500);
    render(createElement(WorkspaceShell, {
      initialEditorPresentationMode: "raw",
      markdown: "# Original" + body,
      sourceInput: ""
    }));
    const source = screen.getByTestId("source-panel").querySelector("textarea")!;
    const title = () => screen.getByTestId("preview-panel").querySelector("h1")?.textContent;
    vi.useFakeTimers();
    try {
      for (let i = 1; i <= 5; i++) {
        fireEvent.change(source, { target: { value: "# Edit " + i + body } });
        act(() => vi.advanceTimersByTime(40));
      }
      expect(title()).toBe("Original");
      act(() => vi.advanceTimersByTime(20));
      expect(title()).toBe("Edit 5");
      fireEvent.change(source, { target: { value: "# Final" + body } });
      act(() => vi.advanceTimersByTime(70));
      expect(title()).toBe("Final");
    } finally {
      vi.useRealTimers();
    }
  });

  it("splits long unheaded Markdown prose into bounded cledit sections", () => {
    const prose = buildUnheadedProse(420);
    const sections = parseStackeditSections(prose);

    expect(sections.join("")).toBe(prose);
    expect(sections.length).toBeGreaterThanOrEqual(8);
    expect(Math.max(...sections.map((section) => section.length))).toBeLessThanOrEqual(4096);
  });

  it("preserves unchanged DOM nodes across single-paragraph edits in MarkdownRenderer", () => {
    const initial = buildMultiSectionDocument(40);
    const edited = initial.replace("EDIT_PROBE_TARGET", "EDIT_PROBE_UPDATED");
    const { container, rerender } = render(createElement(MarkdownRenderer, { markdown: initial }));

    const firstHeading = container.querySelector("#section-1");
    const lastHeading = container.querySelector("#section-40");
    expect(firstHeading).not.toBeNull();
    expect(lastHeading).not.toBeNull();

    rerender(createElement(MarkdownRenderer, { markdown: edited }));

    expect(container.querySelector("#section-1")).toBe(firstHeading);
    expect(container.querySelector("#section-40")).toBe(lastHeading);
    expect(container.textContent).toContain("EDIT_PROBE_UPDATED");
  });

  it("produces zero reverse scroll-echo writes during split-mode sync-scroll", async () => {
    const doc = buildMultiSectionDocument(20);
    render(createElement(WorkspaceShell, { markdown: doc, sourceInput: "" }));

    const richEditor = screen.getByTestId("editor-rich-surface");
    const preview = screen.getByTestId("preview-scroll-region");

    await waitFor(() => {
      expect(getBoundStackeditEditor(richEditor)).not.toBeNull();
    }, { timeout: 10000 });

    const rafQueue = new Map<number, FrameRequestCallback>();
    let nextRafId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue.delete(id);
    });

    function flushRaf() {
      for (let guard = 0; guard < 10 && rafQueue.size > 0; guard += 1) {
        const entries = [...rafQueue.entries()];
        rafQueue.clear();
        for (const [, cb] of entries) {
          cb(performance.now());
        }
      }
    }

    let editorTop = 0;
    let previewTop = 0;
    let harnessDriven = false;
    let activeInitiator: "editor" | "preview" | null = null;
    let scrollEchoCount = 0;
    let hopDepth = 0;

    function instrument(
      element: HTMLElement,
      name: "editor" | "preview",
      scrollHeight: number,
      getTop: () => number,
      setTop: (next: number) => void
    ) {
      Object.defineProperties(element, {
        clientHeight: { configurable: true, value: 600 },
        scrollHeight: { configurable: true, value: scrollHeight },
        scrollTop: {
          configurable: true,
          get: getTop,
          set(nextValue: number) {
            const normalized = Math.max(0, Number(nextValue) || 0);
            const changed = Math.abs(getTop() - normalized) > 0.5;
            setTop(normalized);
            if (!harnessDriven && changed) {
              if (activeInitiator && name === activeInitiator) {
                scrollEchoCount += 1;
              }
              if (hopDepth < 2) {
                hopDepth += 1;
                element.dispatchEvent(new Event("scroll"));
              }
            }
          }
        }
      });
    }

    instrument(richEditor, "editor", 12000, () => editorTop, (v) => { editorTop = v; });
    instrument(preview, "preview", 18000, () => previewTop, (v) => { previewTop = v; });

    for (let tick = 1; tick <= 20; tick += 1) {
      await act(async () => {
        hopDepth = 0;
        if (tick % 2 === 1) {
          activeInitiator = "preview";
          harnessDriven = true;
          preview.scrollTop = tick * 400;
          harnessDriven = false;
          fireEvent.scroll(preview);
        } else {
          activeInitiator = "editor";
          harnessDriven = true;
          richEditor.scrollTop = tick * 250;
          harnessDriven = false;
          fireEvent.scroll(richEditor);
        }
        flushRaf();
      });
    }

    expect(scrollEchoCount).toBe(0);
  });

  it("creates zero IntersectionObserver observations when OutlinePanel is closed", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    const MockObserver = vi.fn(() => ({
      observe,
      unobserve: vi.fn(),
      disconnect,
      takeRecords: () => []
    }));

    vi.stubGlobal("IntersectionObserver", MockObserver);

    const heading = document.createElement("h2");
    heading.id = "section-1";
    document.body.appendChild(heading);

    try {
      const { unmount } = render(
        createElement(OutlinePanel, {
          documentTitle: "Test",
          headings: [{ depth: 2, id: "section-1", text: "Section 1" }],
          messages: getMessages("en").workspace.preview,
          onClose: vi.fn(),
          onNavigate: vi.fn(),
          onToggle: vi.fn(),
          open: false
        })
      );

      expect(observe).not.toHaveBeenCalled();
      unmount();
    } finally {
      heading.remove();
      vi.unstubAllGlobals();
    }
  });

  it("updates ImmersiveReaderOverlay scroll progress via rAF transform without re-rendering content", () => {
    const rafQueue: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });

    render(
      createElement(ImmersiveReaderOverlay, {
        documentTitle: "Immersive",
        headings: [{ depth: 1, id: "title", text: "Title" }],
        locale: "en",
        markdown: "# Title\n\nBody paragraph.",
        messages: getMessages("en").workspace.preview,
        onClose: vi.fn(),
        readerStyle: {}
      })
    );

    const scrollRegion = screen.getByTestId("immersive-reader-scroll-region");
    const progressBar = screen.getByTestId("immersive-reader-progress").firstElementChild as HTMLSpanElement;
    const headingNode = screen.getByRole("heading", { level: 1, name: "Title" });

    Object.defineProperties(scrollRegion, {
      clientHeight: { configurable: true, value: 400 },
      scrollHeight: { configurable: true, value: 1400 },
      scrollTop: { configurable: true, value: 500, writable: true }
    });

    fireEvent.scroll(scrollRegion);
    while (rafQueue.length > 0) {
      rafQueue.shift()?.(performance.now());
    }

    expect(progressBar.style.transform).toBe("scaleX(0.5)");
    expect(screen.getByRole("heading", { level: 1, name: "Title" })).toBe(headingNode);
  });
});
