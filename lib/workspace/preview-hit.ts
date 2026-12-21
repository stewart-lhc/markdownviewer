import { diagramSource } from "./mermaid-position";
import { previewSourceTarget, type PreviewSourcePositionTarget } from "./workspace-tabs";

export function codeRoot(block: HTMLElement) {
  if (block.matches(".mermaid-frame")) return block.querySelector<HTMLElement>("[data-diagram-source]");
  return block.matches("pre, .code-frame") ? block.querySelector("code") : null;
}

// A KaTeX formula contains both accessible MathML and visual glyphs. Count
// its TeX annotation once and measure the visible formula as a single unit.
export function* previewTextRuns(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      const element = node as Element;
      if (element.matches(".markdown-task, .code-toolbar, .task-source-button, .katex-mathml, .katex-html")) {
        return NodeFilter.FILTER_REJECT;
      }
      return element.classList.contains("katex") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Text) yield { node, text: node.data };
    else if (node instanceof HTMLElement) yield { node, text: node.querySelector("annotation")?.textContent ?? "" };
  }
}

export function diagramText(target: PreviewSourcePositionTarget, markdown: string, starts: number[]) {
  return markdown.slice(starts[target.startLine], starts[target.endLine] ?? markdown.length);
}

export function hasFence(markdown: string, start: number) {
  return /^(?:\s*>\s*)*\s*(?:~{3,}|\x60{3,})/.test(markdown.slice(start, start + 80));
}

// Stop at either the source caret or the clicked rendered column. The same
// mapping in both directions keeps punctuation and link URLs out of the count.
export function matchColumns(source: string, visible: string, sourceLimit = source.length, visibleLimit = visible.length) {
  const literal = source.indexOf(visible);
  if (literal >= 0) {
    return {
      column: Math.min(literal + visibleLimit, source.length),
      rendered: Math.max(0, Math.min(sourceLimit - literal, visible.length))
    };
  }
  let column = 0;
  let rendered = 0;
  while (column < sourceLimit && rendered < visible.length) {
    if (source[column] === visible[rendered]) {
      if (rendered >= visibleLimit) break;
      rendered++;
    } else if (source.startsWith("](", column)) {
      const end = source.indexOf(")", column + 2);
      if (end > column) column = end;
    }
    column++;
  }
  return { column, rendered };
}

function pointInText(x: number, y: number) {
  const position = document.caretPositionFromPoint?.(x, y);
  if (position) return { node: position.offsetNode, offset: position.offset };
  // WebKit exposes the older Range API.
  const range = document.caretRangeFromPoint?.(x, y);
  return range && { node: range.startContainer, offset: range.startOffset };
}

export function previewHit(hit: Element, x: number, y: number, markdown: string, starts: number[]) {
  const block = hit.closest<HTMLElement>("[data-sourcepos]");
  if (!block) return null;
  const target = previewSourceTarget(block);
  if (!target || target.startLine > starts.length) return null;
  const base = starts[target.startLine - 1];
  const svg = block.matches(".mermaid-frame") && block.querySelector<SVGSVGElement>(".mermaid-svg-inner svg");
  if (svg) {
    const part = diagramSource(svg, diagramText(target, markdown, starts), hit);
    if (!part) return null;
    return { offset: starts[target.startLine + part.row] + part.column, part: part.element };
  }

  if (block.matches(".katex-display, .katex-error")) {
    // The opening delimiter occupies its own line for display math.
    return { offset: target.endLine > target.startLine ? starts[target.startLine] ?? base : base };
  }
  const code = codeRoot(block);
  const root = code ?? block;
  let line = target.startLine + (code && hasFence(markdown, base) ? 1 : 0);
  const formula = hit.closest(".katex");
  const point = formula ? { node: formula, offset: 0 } : pointInText(x, y);
  if (!point || !root.contains(point.node) || (!formula && point.node.nodeType !== Node.TEXT_NODE)) {
    return { offset: starts[line - 1] ?? base };
  }
  let before = "";
  let after = "";
  let found = false;
  for (const { node, text } of previewTextRuns(root)) {
    if (node === point.node) {
      before += text.slice(0, point.offset);
      after = text.slice(point.offset);
      found = true;
    } else if (found) {
      after += text;
    } else {
      before += text;
    }
    if (found && after.includes("\n")) break;
  }
  if (!found) return null;
  const rows = before.split("\n");
  line = Math.min(target.endLine, line + rows.length - 1);
  const start = starts[line - 1];
  if (start === undefined) return null;
  const source = markdown.slice(start, (starts[line] ?? markdown.length + 1) - 1);
  const prefix = rows.at(-1)!;
  const visible = prefix + after.split("\n", 1)[0];
  const { column } = matchColumns(source, visible, source.length, prefix.length);
  return { offset: start + column };
}

// Mermaid captures its pointer on the pan surface. Remember what was actually
// pressed, and never turn a pan, text selection or control click into an edit.
export function listenForPreviewClicks(preview: HTMLElement, navigate: (hit: Element, x: number, y: number) => boolean) {
  let down: PointerEvent | null = null;
  let dragged = false;
  const controller = new AbortController();
  const options = { signal: controller.signal, capture: true };
  preview.addEventListener("pointerdown", event => {
    down = event;
    dragged = false;
  }, options);
  preview.addEventListener("pointermove", event => {
    if (down && event.buttons && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) > 4) dragged = true;
  }, options);
  preview.addEventListener("pointercancel", () => { down = null; }, options);
  preview.addEventListener("click", event => {
    const pressed = down;
    down = null;
    const hit = pressed?.target ?? event.target;
    if (!(hit instanceof Element) || !preview.contains(hit) || event.defaultPrevented || event.button !== 0 ||
        event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || event.detail > 1 || dragged ||
        hit.closest("a:not(.heading-anchor),button,input,select,textarea,summary,[role=button],[contenteditable],.markdown-task,.code-toolbar,.mermaid-toolbar,.mermaid-lightbox,.mermaid-viewer-controls")) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && preview.contains(selection.anchorNode)) return;
    const heading = hit.closest(".heading-anchor");
    if (heading && event.detail === 0) return;
    if (navigate(hit, event.clientX, event.clientY) && heading) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, options);
  return () => controller.abort();
}
