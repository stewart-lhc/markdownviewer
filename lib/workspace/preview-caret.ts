import { diagramElement } from "./mermaid-position";
import { codeRoot, diagramText, hasFence, listenForPreviewClicks, matchColumns, previewHit, previewTextRuns } from "./preview-hit";
import { getBoundStackeditEditor } from "./stackedit-cledit";
import { isReadingJumpActive, rawCaretRect } from "./reading-position";
import {
  buildMarkdownLineStarts,
  buildPreviewSourcePositionTargets,
  findPreviewSourcePositionTarget,
  getMarkdownLineForOffset,
  getPreviewSourceScope,
  type PreviewSourcePositionTarget
} from "./workspace-tabs";

type Row = { center: number; height: number; part?: DOMRect };
type SetTop = (element: HTMLElement, top: number) => void;

function textRect(node: Node, offset: number) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  const rect = range.getBoundingClientRect();
  if (rect.height || node.nodeType !== Node.TEXT_NODE) return rect;
  // At a run boundary Chromium can return an empty collapsed range.
  if (offset < (node as Text).length) range.setEnd(node, offset + 1);
  else if (offset) range.setStart(node, offset - 1);
  return range.getBoundingClientRect();
}

function editorCaretCenter(editor: HTMLElement, offset: number, allowOffscreen: boolean) {
  const bounds = editor.getBoundingClientRect();
  let center: number;
  if (editor instanceof HTMLTextAreaElement) {
    const rect = rawCaretRect(editor, offset);
    if (!rect.height) return null;
    center = bounds.top + editor.clientTop + rect.top + rect.height / 2 - editor.scrollTop;
  } else {
    const selection = window.getSelection();
    if (!selection?.focusNode || !editor.contains(selection.focusNode)) return null;
    const rect = textRect(selection.focusNode, selection.focusOffset);
    if (!rect.height) return null;
    center = rect.top + rect.height / 2;
  }
  return allowOffscreen || (center >= bounds.top && center <= bounds.bottom) ? center : null;
}

// Block source positions cover multiple rows. Resolve just the matching line
// across nested emphasis, links, hard breaks and syntax-highlighted code spans.
function measureRow(
  target: PreviewSourcePositionTarget, line: number, source: string, column: number, fenced: boolean,
  diagram?: { text: string; preferred?: Element }
): Row {
  const block = target.element;
  const code = codeRoot(block);
  const root = code ?? block;
  const bounds = block.getBoundingClientRect();
  if (diagram && !code && line >= target.startLine && line <= target.endLine) {
    const svg = block.querySelector<SVGSVGElement>(".mermaid-svg-inner svg");
    const row = line - target.startLine - 1;
    const part = svg && (diagram.preferred && svg.contains(diagram.preferred)
      ? diagram.preferred : diagramElement(svg, diagram.text, row, column));
    if (part) {
      const rect = part.getBoundingClientRect();
      return { center: rect.top + rect.height / 2, height: rect.height + 10, part: rect };
    }
    // Fences, directives and comments have no drawable element. Distinguish
    // them with an insertion mark instead of highlighting an unrelated node.
    const progress = (line - target.startLine) / Math.max(1, target.endLine - target.startLine);
    return { center: bounds.top + 4 + progress * (bounds.height - 8), height: 3 };
  }
  if (block.matches(".katex-display, .katex-error") && line >= target.startLine && line <= target.endLine) {
    const math = block.querySelector(".katex-html")?.getBoundingClientRect() ?? bounds;
    return { center: math.top + math.height / 2, height: math.height + 6 };
  }
  if (!source.trim() && !code) {
    return { center: line < target.startLine ? bounds.top - 5 : bounds.bottom + 5, height: 3 };
  }
  if (block.matches("tr,hr") || line < target.startLine || line > target.endLine) {
    return { center: bounds.top + bounds.height / 2, height: Math.min(42, Math.max(4, bounds.height)) };
  }

  const fence = code && fenced;
  if (fence && (line === target.startLine || (line === target.endLine && /^\s*(?:~{3,}|`{3,})\s*$/.test(source)))) {
    return { center: line === target.startLine ? bounds.top + 4 : bounds.bottom - 4, height: 4 };
  }
  let remaining = Math.max(0, line - target.startLine - (fence ? 1 : 0));
  const runs: { node: Text | HTMLElement; start: number; length: number }[] = [];
  let visible = "";
  for (const { node, text } of previewTextRuns(root)) {
    let start = 0;
    while (remaining > 0) {
      const end = text.indexOf("\n", start);
      if (end < 0) break;
      start = end + 1;
      remaining--;
    }
    if (remaining) continue;
    const newline = text.indexOf("\n", start);
    const end = newline < 0 ? text.length : newline;
    if (end > start || newline >= 0) {
      runs.push({ node, start, length: end - start });
      visible += text.slice(start, end);
    }
    if (newline >= 0) break;
  }

  let index = matchColumns(source, visible, column).rendered;
  for (const [i, run] of runs.entries()) {
    // A formula may wrap away from the text immediately before it.
    if (index < run.length || (index === run.length && !(runs[i + 1]?.node instanceof HTMLElement))) {
      const rect = run.node instanceof Text ? textRect(run.node, run.start + index) : run.node.getBoundingClientRect();
      if (rect.height) {
        // Include superscripts, subscripts and tall fractions on this visual
        // line only, even if the caret sits on adjacent prose or punctuation.
        let top = rect.top;
        let bottom = rect.bottom;
        for (const { node } of runs) {
          if (node instanceof Text) continue;
          for (const base of node.querySelectorAll(".katex-html > .base")) {
            const box = base.getBoundingClientRect();
            if (box.bottom <= rect.top || box.top >= rect.bottom) continue;
            top = Math.min(top, box.top);
            bottom = Math.max(bottom, box.bottom);
          }
        }
        return { center: (top + bottom) / 2, height: bottom - top + 5 };
      }
    }
    index = Math.max(0, index - run.length);
  }
  // Images, formulas and other non-text blocks have no DOM caret.
  return { center: bounds.top + Math.min(bounds.height / 2, 18), height: Math.min(36, bounds.height) };
}

export function createPreviewCaret(
  editor: HTMLElement,
  preview: HTMLDivElement,
  guide: HTMLElement,
  getMarkdown: () => string | null,
  setTop: SetTop,
  cancelPaneSync: () => void
) {
  const editorShell = editor.parentElement;
  let frame: number | undefined;
  let offset: number | null = null;
  let lastText: string | null = null;
  let starts: number[] = [];
  let scope: HTMLElement | null = null;
  let targets: PreviewSourcePositionTarget[] = [];
  let placeEditor = false;
  let clickedPart: Element | undefined;
  let watchedDiagram: HTMLElement | null = null;
  const chartObserver = new MutationObserver(schedule);
  function watchDiagram(block: HTMLElement | null) {
    if (watchedDiagram === block) return;
    chartObserver.disconnect();
    watchedDiagram = block;
    if (block) chartObserver.observe(block, { childList: true, subtree: true });
  }
  let editorBefore = 0;
  let editorAfter = 0;
  function setEditorSpace(before: number, after: number) {
    if (editorBefore !== before) editor.style.setProperty("--source-before", before + "px");
    if (editorAfter !== after) editor.style.setProperty("--source-after", after + "px");
    editorBefore = before;
    editorAfter = after;
  }

  let alignedTop = 0;
  let head = 0;
  let tail = 0;

  function setSpace(before: number, after: number) {
    if (head !== before) preview.style.setProperty("--caret-before", before + "px");
    if (tail !== after) preview.style.setProperty("--caret-after", after + "px");
    head = before;
    tail = after;
  }

  function clear(keepSpace = false) {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    offset = null;
    alignedTop = 0;
    clickedPart = undefined;
    placeEditor = false;
    watchDiagram(null);
    guide.hidden = true;
    editorShell?.style.removeProperty("--editing-line-y");
    guide.removeAttribute("data-source-line");
    guide.removeAttribute("data-diagram");
    if (!keepSpace && (editorBefore || editorAfter)) {
      const originalTop = Math.max(0, editor.scrollTop - editorBefore);
      setEditorSpace(0, 0);
      setTop(editor, originalTop);
    }
    if (!keepSpace && (head || tail)) {
      const originalTop = Math.max(0, preview.scrollTop - head);
      setSpace(0, 0);
      setTop(preview, originalTop);
    }
  }

  function indexMarkdown(markdown: string) {
    if (markdown !== lastText) {
      lastText = markdown;
      starts = buildMarkdownLineStarts(markdown);
      scope = null;
      clickedPart = undefined;
    }
  }

  function align() {
    frame = undefined;
    if (offset === null || document.activeElement !== editor || !preview.isConnected || isReadingJumpActive(preview)) {
      clear();
      return;
    }
    const markdown = getMarkdown();
    if (markdown === null) return; // Wait for a deferred render to catch up.
    let caret = editorCaretCenter(editor, offset, placeEditor);
    if (caret === null) {
      clear();
      return;
    }
    indexMarkdown(markdown);
    const line = getMarkdownLineForOffset(starts, offset);
    const group = getPreviewSourceScope(preview, line);
    let target = scope === group ? findPreviewSourcePositionTarget(targets, line) : null;
    // Lazy math rendering can replace a paragraph without changing Markdown.
    if (!target?.element.isConnected) {
      scope = group;
      targets = buildPreviewSourcePositionTargets(group);
      target = findPreviewSourcePositionTarget(targets, line);
    }
    const body = preview.firstElementChild;
    if (!target || !body || !target.element.isConnected) {
      clear();
      return;
    }
    const start = starts[line - 1];
    const end = starts[line] ?? markdown.length + 1;
    const fenceStart = starts[target.startLine - 1];
    const chart = target.element.matches(".mermaid-frame") ? target.element : null;
    watchDiagram(chart);
    const row = measureRow(target, line, markdown.slice(start, end - 1), offset - start, hasFence(markdown, fenceStart),
      chart ? { text: diagramText(target, markdown, starts), preferred: clickedPart } : undefined);
    const view = preview.getBoundingClientRect();
    if (placeEditor) {
      // Use temporary editor padding at document boundaries so a short source
      // (especially a tall diagram) can meet the clicked row without moving it.
      placeEditor = false;
      const bounds = editor.getBoundingClientRect();
      const y = Math.max(bounds.top + 12, Math.min(bounds.bottom - 12, row.center));
      const position = editor.scrollTop + caret - editorBefore;
      const desired = Math.round(position - y);
      const limit = editor.scrollHeight - editor.clientHeight - editorBefore - editorAfter;
      const room = Math.max(0, editor.clientHeight - 56);
      const before = Math.max(0, Math.min(room, -desired));
      const after = desired > 0 ? Math.max(0, Math.min(room, desired - limit)) : 0;
      setEditorSpace(before, after);
      setTop(editor, Math.max(0, Math.min(editor.scrollHeight - editor.clientHeight, desired + before)));
      caret = position + before - editor.scrollTop;
    }
    const bodyRect = body.getBoundingClientRect();
    const parent = guide.offsetParent ?? preview.parentElement;
    if (!parent) return;
    const parentRect = parent.getBoundingClientRect();
    const editorTop = editorShell?.getBoundingClientRect().top ?? 0;
    const y = Math.max(view.top + 2, Math.min(view.bottom - 2, caret));
    const sourceTop = preview.scrollTop - head;
    const desired = Math.round(sourceTop + row.center - y);
    // Only add the missing scroll range when a short document or the first
    // or last line would otherwise prevent the two rows from lining up.
    const contentEnd = sourceTop + bodyRect.bottom - view.top;
    const before = Math.max(0, -desired);
    const after = desired > 0 ? Math.max(0, Math.ceil(desired + preview.clientHeight - contentEnd)) : 0;
    cancelPaneSync();
    const spaceChanged = head !== before || tail !== after;
    setSpace(before, after);
    const next = desired + before;
    // Shrinking the available scroll range can cause Chrome to scroll before
    // our assignment. Suppress that echo just like an explicit scroll.
    if (spaceChanged || Math.abs(preview.scrollTop - next) >= 1) setTop(preview, next);

    alignedTop = preview.scrollTop;
    const center = row.center + sourceTop + before - alignedTop;
    const top = Math.max(view.top, center - row.height / 2);
    const bottom = Math.min(view.bottom, center + row.height / 2);
    editorShell?.style.setProperty("--editing-line-y", (caret - editorTop) + "px");
    guide.hidden = bottom <= top;
    guide.dataset.sourceLine = String(line);
    guide.style.top = (top - parentRect.top) + "px";
    guide.style.height = Math.max(0, bottom - top) + "px";
    guide.toggleAttribute("data-diagram", !!row.part);
    const left = row.part ? row.part.left - 6 : bodyRect.left - 10;
    const right = row.part ? row.part.right + 6 : bodyRect.right + 10;
    guide.style.left = Math.max(view.left, left) - parentRect.left + "px";
    guide.style.right = Math.max(0, parentRect.right - Math.min(view.right, right)) + "px";
  }

  function schedule() {
    if (offset !== null && frame === undefined) frame = window.requestAnimationFrame(align);
  }
  function follow(next: number) {
    if (document.activeElement !== editor) return;
    if (next !== offset) clickedPart = undefined;
    offset = next;
    schedule();
  }

  // Content can shrink during a deferred edit, even after the scroll echo was
  // consumed. A browser clamp to the new bottom is not a manual scroll.
  function keepFollowing() {
    if (offset === null) return false;
    // A scroll queued before the click can arrive after it, at the same top.
    if (preview.scrollTop === alignedTop) return true;
    if (preview.scrollTop > alignedTop) return false;
    const maxTop = Math.max(0, preview.scrollHeight - preview.clientHeight);
    if (alignedTop <= maxTop || Math.abs(preview.scrollTop - maxTop) > 1) return false;
    schedule();
    return true;
  }

  const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
  resize?.observe(editor);
  resize?.observe(preview);
  if (preview.firstElementChild) resize?.observe(preview.firstElementChild);
  function onBlur(event: FocusEvent) {
    clear(event.relatedTarget instanceof Node && preview.contains(event.relatedTarget));
  }
  editor.addEventListener("blur", onBlur);
  // Switching to source view restores the textarea selection before this
  // tracker mounts, so the focus event may have already fired.
  if (editor instanceof HTMLTextAreaElement && document.activeElement === editor) {
    follow(editor.selectionDirection === "backward" ? editor.selectionStart : editor.selectionEnd);
  }
  const stopClicks = listenForPreviewClicks(preview, (hit, x, y) => {
    const markdown = getMarkdown();
    if (!editor.clientHeight || markdown === null || isReadingJumpActive(preview)) return false;
    indexMarkdown(markdown);
    const match = previewHit(hit, x, y, markdown, starts);
    if (!match || !Number.isFinite(match.offset)) return false;
    const raw = editor instanceof HTMLTextAreaElement;
    const rich = raw ? null : getBoundStackeditEditor(editor);
    if (!raw && !rich) return false;
    cancelPaneSync();
    editor.focus({ preventScroll: true });
    if (raw) editor.setSelectionRange(match.offset, match.offset);
    else rich?.selectionMgr.setSelectionStartEnd(match.offset, match.offset);
    alignedTop = preview.scrollTop;
    placeEditor = true;
    follow(match.offset);
    clickedPart = match.part;
    return true;
  });
  return {
    follow,
    clear,
    refresh: schedule,
    keepFollowing,
    destroy() {
      resize?.disconnect();
      stopClicks();
      editor.removeEventListener("blur", onBlur);
      clear();
    }
  };
}
