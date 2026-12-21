// Resolve the source line in both ungrouped documents and chunk-local source maps.
export function sourceLineOf(block: HTMLElement) {
  const local = Number.parseInt(block.dataset.sourcepos ?? "", 10);
  const start = Number(block.closest<HTMLElement>("[data-source-start]")?.dataset.sourceStart ?? 1);
  return Number.isFinite(local) && local > 0 ? start + local - 1 : null;
}

// A textarea exposes offsets but not the caret rectangle. Mirror through the end
// of this line so wrapping inside a word uses the same available width.
export function rawCaretRect(editor: HTMLTextAreaElement, offset: number) {
  const style = getComputedStyle(editor);
  const mirror = document.createElement("div");
  Object.assign(mirror.style, {
    position: "fixed", left: "0", top: "0", visibility: "hidden", pointerEvents: "none",
    boxSizing: "border-box", width: editor.clientWidth + "px", padding: style.padding,
    // The font shorthand can be empty for font-variant-ligatures: none.
    fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
    fontStyle: style.fontStyle, fontVariantLigatures: style.fontVariantLigatures,
    fontStretch: style.fontStretch, wordSpacing: style.wordSpacing,
    lineHeight: style.lineHeight, tabSize: style.tabSize,
    letterSpacing: style.letterSpacing, whiteSpace: style.whiteSpace,
    overflowWrap: style.overflowWrap, wordBreak: style.wordBreak, direction: style.direction
  });
  const text = editor.value;
  const end = text.indexOf("\n", offset);
  const node = document.createTextNode(text.slice(0, end === -1 ? text.length : end) + "\u200b");
  mirror.append(node);
  document.body.append(mirror);
  try {
    const range = document.createRange();
    range.setStart(node, Math.min(text.length, offset));
    range.collapse(true);
    return range.getBoundingClientRect();
  } finally {
    mirror.remove();
  }
}

function rawLineTop(editor: HTMLTextAreaElement, line: number) {
  let start = 0;
  for (let i = 1; i < line; i++) {
    const newline = editor.value.indexOf("\n", start);
    if (newline < 0) break;
    start = newline + 1;
  }
  return rawCaretRect(editor, start).top;
}

function richLineTop(editor: HTMLElement, line: number) {
  // Walk only as far as the requested line. A cledit section can contain
  // several visual lines and native or hidden newline text nodes.
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let remaining = line - 1;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    let offset = 0;
    while (remaining > 0) {
      const newline = text.indexOf("\n", offset);
      if (newline < 0) break;
      offset = newline + 1;
      remaining--;
    }
    if (remaining || offset === text.length) continue;
    const range = document.createRange();
    range.setStart(node, offset);
    range.setEnd(node, offset + 1);
    const bounds = range.getBoundingClientRect?.();
    if (bounds?.height) return bounds.top - editor.getBoundingClientRect().top + editor.scrollTop;
  }
  return null;
}

type SetTop = (element: HTMLElement, top: number) => void;

export function alignEditorWithBlock(editor: HTMLElement | null, block: HTMLElement, setTop: SetTop) {
  const line = sourceLineOf(block);
  if (!line || !editor?.clientHeight) return;
  const top = editor instanceof HTMLTextAreaElement ? rawLineTop(editor, line) : richLineTop(editor, line);
  if (top !== null) setTop(editor, Math.max(top - 12, 0));
}

// Select only the character inside the task brackets. Typing an x or space is
// a normal textarea edit, including its native undo and redo behavior.
export function focusTaskSource(editor: HTMLElement | null, line: number) {
  if (!(editor instanceof HTMLTextAreaElement) || line < 1) return;
  const value = editor.value;
  let start = 0;
  for (let index = 1; index < line; index++) {
    const newline = value.indexOf("\n", start);
    if (newline < 0) return;
    start = newline + 1;
  }
  const end = value.indexOf("\n", start);
  const text = value.slice(start, end === -1 ? undefined : end);
  const marker = text.search(/\[[ xX]\]/);
  if (marker === -1) return;
  editor.focus({ preventScroll: true });
  editor.setSelectionRange(start + marker + 1, start + marker + 2);
  editor.scrollTop = Math.max(0, rawLineTop(editor, line) - editor.clientHeight / 4);
}

const pendingJumps = new WeakMap<HTMLElement, AbortController>();

export function isReadingJumpActive(preview: HTMLElement) {
  return pendingJumps.has(preview);
}

function beginReadingJump(preview: HTMLElement, editor?: HTMLElement | null) {
  pendingJumps.get(preview)?.abort();
  const jump = new AbortController();
  const { signal } = jump;
  pendingJumps.set(preview, jump);
  const stop = () => jump.abort();
  signal.addEventListener("abort", () => pendingJumps.delete(preview));
  // Ignore proportional pane sync only while making this intentional jump.
  // A wheel, touch, key or scrollbar action immediately takes precedence.
  for (const pane of [preview, editor]) {
    if (!pane) continue;
    for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
      pane.addEventListener(type, stop, { signal, passive: true });
    }
  }
  return { signal, stop };
}

export function jumpToHeading(preview: HTMLElement, target: HTMLElement, editor: HTMLElement | null, setTop: SetTop) {
  const { signal, stop } = beginReadingJump(preview, editor);
  let finishTimer: number;
  const targetTop = () => Math.max(0,
    target.getBoundingClientRect().top - preview.getBoundingClientRect().top + preview.scrollTop - 12
  );
  signal.addEventListener("abort", () => window.clearTimeout(finishTimer));
  function settle() {
    window.clearTimeout(finishTimer);
    finishTimer = window.setTimeout(() => {
      if (target.isConnected && preview.contains(target)) {
        // Lazy content above the target may have changed its height.
        const top = targetTop();
        if (Math.abs(preview.scrollTop - top) > 1) setTop(preview, top);
      }
      stop();
    }, 140);
  }
  preview.addEventListener("scroll", settle, { signal, passive: true });
  alignEditorWithBlock(editor, target, setTop);
  const top = targetTop();
  if (preview.scrollTo && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    preview.scrollTo({ top, behavior: "smooth" });
  } else {
    setTop(preview, top);
  }
  settle();
}

// Immersive and split previews have different text widths. Match the top
// visible source block, then preserve the reader's progress through that block.
export function followReadingPosition(from: HTMLElement, to: HTMLElement, setTop: SetTop) {
  pendingJumps.get(from)?.abort();
  pendingJumps.get(to)?.abort();
  const blocks = ".markdown-body > [data-sourcepos], .markdown-chunk > [data-sourcepos]";
  if (!from.scrollTop) {
    setTop(to, 0);
    return to.querySelector<HTMLElement>(blocks);
  }
  const source = from.querySelectorAll<HTMLElement>(blocks);
  const top = from.getBoundingClientRect().top;
  let low = 0;
  let high = source.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (source[mid].getBoundingClientRect().bottom <= top) low = mid + 1;
    else high = mid;
  }
  const block = source[low];
  if (!block) return null;
  const target = to.querySelectorAll<HTMLElement>(blocks)[low];
  if (!target || sourceLineOf(target) !== sourceLineOf(block)) return null;
  const rect = block.getBoundingClientRect();
  const clipped = top - rect.top;
  function destination() {
    const dest = target.getBoundingClientRect();
    const offset = clipped > 0 && rect.height ? clipped * dest.height / rect.height : clipped;
    return Math.max(0, to.scrollTop + dest.top - to.getBoundingClientRect().top + offset);
  }
  setTop(to, destination());
  // content-visibility can replace provisional block heights as soon as the
  // new scroll region becomes visible. Recheck once after the first paint.
  const expectedTop = to.scrollTop;
  const { signal, stop } = beginReadingJump(to);
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    if (signal.aborted) return;
    if (target.isConnected && to.contains(target) && Math.abs(to.scrollTop - expectedTop) <= 1) {
      const correctedTop = destination();
      if (Math.abs(to.scrollTop - correctedTop) > 1) setTop(to, correctedTop);
    }
    stop();
  }));
  return target;
}
