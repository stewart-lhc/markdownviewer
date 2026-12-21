"use client";

import type { Grammar } from "prismjs";
import { commonTextEdges } from "@/lib/markdown/text-change";

export type StackeditEditor = {
  focus: () => void;
  getContent: () => string;
  init: (options: {
    content: string;
    sectionHighlighter: (section: { text: string }) => string;
    sectionParser: (text: string) => string[];
    canEditSectionInPlace?: (before: string, after: string) => boolean;
  }) => void;
  on: (eventName: string, listener: (...args: unknown[]) => void) => void;
  replace: (start: number, end: number, value: string) => {
    end: number;
    range: Range | null;
    start: number;
  };
  selectionMgr: {
    hasFocus?: boolean;
    saveSelectionState: (isRangeFromSelection?: boolean, adjustScroll?: boolean, forceAdjust?: boolean) => void;
    selectionEnd: number;
    selectionStart: number;
    setSelectionStartEnd: (start: number, end: number) => void;
  };
  undoMgr: {
    clear: () => void;
    setCurrentMode: (mode: "single") => void;
    redo: () => void;
    undo: () => void;
  };
  setContent: (value: string, noUndo?: boolean, maxStartOffset?: number) => {
    end: number;
    range: Range | null;
    start: number;
  };
  toggleEditable: (isEditable: boolean) => void;
};

type CleditFactory = (contentElt: HTMLElement, scrollElt?: HTMLElement, isMarkdown?: boolean) => StackeditEditor;

let cleditFactoryPromise: Promise<CleditFactory> | null = null;
let prismPromise: Promise<typeof import("prismjs").default> | null = null;
let cachedMarkdownGrammar: Grammar | null = null;
const editorSurfaceMap = new WeakMap<HTMLElement, StackeditEditor>();

const MAX_SECTION_LINES = 20;
const MAX_SECTION_CHARS = 1280;
const HARD_MAX_SECTION_LINES = 24;
const HARD_MAX_SECTION_CHARS = 1536;

// Editing within a word cannot open or close a block. Avoid the shortcut at
// size boundaries, where even a single letter could move the next split.
export function canEditStackeditSectionInPlace(before: string, after: string) {
  if (Math.max(before.length, after.length) >= MAX_SECTION_CHARS || before === after) return false;
  const { prefix, suffix } = commonTextEdges(before, after);
  if (prefix === 0 || !/\p{L}/u.test(before[prefix - 1])) return false;
  const word = /^[\p{L}\p{N}\p{M}]*$/u;
  return word.test(before.slice(prefix, before.length - suffix)) &&
    word.test(after.slice(prefix, after.length - suffix));
}

export function ensureStackeditTrailingLf(markdown: string) {
  // The editor consumes one sentinel LF. Preserve the document's own final
  // newline(s) when toggling Raw/Rich or inserting a formatting template.
  return `${markdown}\n`;
}

export function normalizeStackeditContent(markdown: string) {
  return markdown.endsWith("\n") ? markdown.slice(0, -1) : markdown;
}

function matchFenceOpen(line: string): { char: "`" | "~"; length: number } | null {
  const match = line.match(/^(?: {0,3}|(?: {4}|\t)+)(`{3,}|~{3,})(.*)$/);

  if (!match) {
    return null;
  }

  const marker = match[1];
  const info = match[2];
  const char = marker[0] as "`" | "~";

  if (char === "`" && info.includes("`")) {
    return null;
  }

  return { char, length: marker.length };
}

function isFenceClose(line: string, fence: { char: "`" | "~"; length: number }) {
  const trimmed = line.replace(/^[ \t]+/, "").replace(/[ \t\r]+$/, "");

  if (trimmed.length < fence.length || trimmed[0] !== fence.char) {
    return false;
  }

  for (let index = 1; index < trimmed.length; index += 1) {
    if (trimmed[index] !== fence.char) {
      return false;
    }
  }

  return true;
}

function isAtxHeadingLine(line: string) {
  return /^#{1,6}[ \t]+\S/.test(line);
}

function isSetextTextCandidateFast(line: string, firstChar: number, firstNonSpaceOffset: number, hasTabIndent: boolean) {
  // Blockquotes (`>`), ATX headings (`#`), and pipe-leading tables (`|`) are not Setext headings
  if (!hasTabIndent && firstNonSpaceOffset <= 3) {
    if (firstChar === 62 || firstChar === 35 || firstChar === 124) {
      return false;
    }
    // Bullet/ordered list items
    if (firstChar === 45 || firstChar === 42 || firstChar === 43) {
      const nextChar = line.charCodeAt(firstNonSpaceOffset + 1);
      if (nextChar === 32 || nextChar === 9) {
        return false;
      }
    } else if (firstChar >= 48 && firstChar <= 57) {
      if (/^ {0,3}\d+\.[ \t]/.test(line)) {
        return false;
      }
    }
  }

  return true;
}

function isSetextUnderline(line: string) {
  return /^[ \t]*(?:=+|-+)[ \t\r]*$/.test(line);
}

export function parseStackeditSections(text: string) {
  if (text.length === 0) {
    return [""];
  }

  const sections: string[] = [];
  let sectionStart = 0;
  let sectionLineCount = 0;
  let hasPendingBlankSplit = false;
  let activeFence: { char: "`" | "~"; length: number } | null = null;
  let inDisplayMath = false;
  let inHtmlComment = false;
  let inTable = false;
  let skipSetextUnderlineCheck = false;

  let lineStart = 0;

  while (lineStart < text.length) {
    const newlineIndex = text.indexOf("\n", lineStart);
    const lineEnd = newlineIndex === -1 ? text.length : newlineIndex;
    const nextLineStart = newlineIndex === -1 ? text.length : newlineIndex + 1;

    // Fast scan of leading whitespace directly on `text`
    let firstNonSpacePos = lineStart;
    let hasTabIndent = false;
    while (firstNonSpacePos < lineEnd) {
      const code = text.charCodeAt(firstNonSpacePos);
      if (code === 32) {
        firstNonSpacePos += 1;
      } else if (code === 9) {
        hasTabIndent = true;
        firstNonSpacePos += 1;
      } else {
        break;
      }
    }
    const leadingSpaces = firstNonSpacePos - lineStart;
    const isBlank =
      firstNonSpacePos === lineEnd ||
      (firstNonSpacePos === lineEnd - 1 && text.charCodeAt(firstNonSpacePos) === 13);

    if (activeFence) {
      const line = text.slice(lineStart, lineEnd);
      if (isFenceClose(line, activeFence)) {
        activeFence = null;
      }

      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    if (inDisplayMath) {
      const line = text.slice(lineStart, lineEnd);
      if (line.includes("$$")) {
        inDisplayMath = false;
      }

      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    if (inHtmlComment) {
      const line = text.slice(lineStart, lineEnd);
      const lastOpen = line.lastIndexOf("<!--");
      const lastClose = line.lastIndexOf("-->");

      if (lastClose !== -1 && lastClose > lastOpen) {
        inHtmlComment = false;
      }

      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    if (skipSetextUnderlineCheck) {
      skipSetextUnderlineCheck = false;
      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    if (isBlank) {
      inTable = false;
      if (sectionLineCount + 1 >= MAX_SECTION_LINES || nextLineStart - sectionStart >= MAX_SECTION_CHARS) {
        hasPendingBlankSplit = true;
      }

      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    const line = text.slice(lineStart, lineEnd);
    const firstChar = text.charCodeAt(firstNonSpacePos);

    let isHeadingStart = leadingSpaces === 0 && firstChar === 35 && isAtxHeadingLine(line);
    let isSetextStart = false;

    if (!isHeadingStart && nextLineStart < text.length) {
      // Peek at next line's first non-space char (`=` = 61, `-` = 45) before any regex/slice
      let nextPos = nextLineStart;
      while (nextPos < text.length) {
        const c = text.charCodeAt(nextPos);
        if (c === 32 || c === 9) {
          nextPos += 1;
        } else {
          break;
        }
      }
      const nextFirstChar = nextPos < text.length ? text.charCodeAt(nextPos) : 0;

      if (
        (nextFirstChar === 61 || nextFirstChar === 45) &&
        isSetextTextCandidateFast(line, firstChar, leadingSpaces, hasTabIndent)
      ) {
        const nextNewline = text.indexOf("\n", nextLineStart);
        const nextLineEnd = nextNewline === -1 ? text.length : nextNewline;
        const nextLine = text.slice(nextLineStart, nextLineEnd);

        if (isSetextUnderline(nextLine)) {
          isHeadingStart = true;
          isSetextStart = true;
        }
      }
    }

    const isBlockquoteLine = !hasTabIndent && leadingSpaces <= 3 && firstChar === 62;
    const isLeadingPipe = !hasTabIndent && leadingSpaces <= 3 && firstChar === 124;

    if (isHeadingStart) {
      inTable = false;
    } else if (inTable) {
      if (!isLeadingPipe && !line.includes("|")) {
        inTable = false;
      }
    } else if (isLeadingPipe) {
      inTable = true;
    } else if (!isBlockquoteLine && line.includes("|") && nextLineStart < text.length) {
      const nextNewline = text.indexOf("\n", nextLineStart);
      const nextLineEnd = nextNewline === -1 ? text.length : nextNewline;
      const nextLine = text.slice(nextLineStart, nextLineEnd);

      if (/^[ ]{0,3}(?:[|][ ]*[-:]+[-| :]*|[-:]+[ ]*[|][-| :]*)[ \t\r]*$/.test(nextLine)) {
        inTable = true;
      }
    }

    const reachedHardLimit =
      lineStart > sectionStart &&
      (sectionLineCount >= HARD_MAX_SECTION_LINES || lineStart - sectionStart >= HARD_MAX_SECTION_CHARS);
    const canHardSplit = reachedHardLimit && !inTable && !isBlockquoteLine && !isSetextStart;

    if ((isHeadingStart || hasPendingBlankSplit || canHardSplit) && lineStart > sectionStart) {
      sections.push(text.slice(sectionStart, lineStart));
      sectionStart = lineStart;
      sectionLineCount = 0;
    }

    hasPendingBlankSplit = false;

    if (isSetextStart) {
      skipSetextUnderlineCheck = true;
      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    if (firstChar === 96 || firstChar === 126) {
      const fenceOpen = matchFenceOpen(line);

      if (fenceOpen) {
        inTable = false;
        activeFence = fenceOpen;
        sectionLineCount += 1;
        lineStart = nextLineStart;
        continue;
      }
    }

    if (firstChar === 36 && text.charCodeAt(firstNonSpacePos + 1) === 36) {
      const closingMathIndex = line.indexOf("$$", leadingSpaces + 2);

      if (closingMathIndex === -1) {
        inTable = false;
        inDisplayMath = true;
      }

      sectionLineCount += 1;
      lineStart = nextLineStart;
      continue;
    }

    if (line.includes("<!--")) {
      const lastCommentOpen = line.lastIndexOf("<!--");
      const lastCommentClose = line.lastIndexOf("-->");

      if (lastCommentClose === -1 || lastCommentClose < lastCommentOpen) {
        inTable = false;
        inHtmlComment = true;
      }
    }

    sectionLineCount += 1;
    lineStart = nextLineStart;
  }

  if (sectionStart < text.length || sections.length === 0) {
    sections.push(text.slice(sectionStart));
  }

  return sections;
}

function buildStackeditMarkdownGrammar() {
  const charInsideUrl = "(&|[-A-Z0-9+@#/%?=~_|[\\]()!:,.;])";
  const charEndingUrl = "(&|[-A-Z0-9+@#/%=~_|[\\])])";
  const urlPattern = new RegExp(`(https?|ftp)(://${charInsideUrl}*${charEndingUrl})(?=$|\\W)`, "gi");
  const emailPattern = /(?:mailto:)?([-.\w]+\@[-a-z0-9]+(\.[-a-z0-9]+)*\.[a-z]+)/gi;

  const grammar: Grammar = {};
  const insideFences: Grammar = {
    "cl cl-pre md-token--syntax": /`{3}|~{3}/
  };

  grammar["pre gfm"] = {
    pattern: /^(`{3}|~{3}).*\n(?:[\s\S]*?)\n\1 *$/gm,
    inside: insideFences
  };
  grammar.li = {
    pattern: new RegExp(
      [
        "^ {0,3}(?:[*+\\-]|\\d+\\.)[ \\t].+\\n",
        "(?:",
        "(?:",
        ".*\\S.*\\n",
        "|",
        "[ \\t]*\\n(?! ?\\S)",
        ")",
        ")*"
      ].join(""),
      "gm"
    ),
    inside: {
      "cl cl-li md-token--syntax": /^[ \t]*([*+\-]|\d+\.)[ \t]/gm
    }
  };
  grammar.li.inside["pre gfm"] = {
    pattern: /^((?: {4}|\t)+)(`{3}|~{3}).*\n(?:[\s\S]*?)\n\1\2\s*$/gm,
    inside: insideFences
  };
  grammar.blockquote = {
    pattern: /^ {0,3}>.+(?:\n[ \t]*\S.*)*/gm,
    inside: {
      "cl cl-gt md-token--syntax": /^\s*>/gm,
      li: grammar.li
    }
  };
  grammar["h1 alt md-token--heading-text"] = {
    pattern: /^.+\n=+[ \t]*$/gm,
    inside: {
      "cl cl-hash md-token--syntax": /=+[ \t]*$/
    }
  };
  grammar["h2 alt md-token--heading-text"] = {
    pattern: /^.+\n-+[ \t]*$/gm,
    inside: {
      "cl cl-hash md-token--syntax": /-+[ \t]*$/
    }
  };

  for (let level = 6; level >= 1; level -= 1) {
    grammar[`h${level} md-token--heading-text`] = {
      pattern: new RegExp(`^#{${level}}[ \t].+$`, "gm"),
      inside: {
        "cl cl-hash md-token--syntax": new RegExp(`^#{${level}}`)
      }
    };
  }

  grammar.table = {
    pattern: new RegExp(
      [
        "^",
        "[ ]{0,3}",
        "[|]",
        ".+\\n",
        "[ ]{0,3}",
        "[|][ ]*[-:]+[-| :]*\\n",
        "(?:[ \t]*[|].*\\n?)*",
        "$"
      ].join(""),
      "gm"
    ),
    inside: {}
  };
  grammar["table alt"] = {
    pattern: new RegExp(
      [
        "^",
        "[ ]{0,3}",
        "\\S.*[|].*\\n",
        "[ ]{0,3}",
        "[-:]+[ ]*[|][-| :]*\\n",
        "(?:.*[|].*\\n?)*",
        "$"
      ].join(""),
      "gm"
    ),
    inside: {}
  };
  grammar.hr = {
    pattern: /^ {0,3}([*\-_] *){3,}$/gm
  };
  grammar.p = {
    pattern: /^ {0,3}\S.*$(\n.*\S.*)*/gm,
    inside: {}
  };
  grammar.pre = {
    pattern: /(?: {4}|\t).*\S.*\n((?: {4}|\t).*\n)*/g
  };

  const rest: Grammar = {
    "code md-token--code-text": {
      pattern: /(`+)[\s\S]*?\1/g,
      inside: {
        "cl cl-code md-token--syntax": /`/
      }
    },
    img: {
      pattern: /!\[.*?\]\(.+?\)/g,
      inside: {
        "cl cl-title": /['‘][^'’]*['’]|["“][^"”]*["”](?=\)$)/,
        "cl cl-src md-token--link-url": {
          pattern: /(\]\()[^\('" \t]+(?=[\)'" \t])/,
          lookbehind: true
        }
      }
    },
    link: {
      pattern: /\[.*?\]\(.+?\)/gm,
      inside: {
        "cl cl-underlined-text md-token--link-text": {
          pattern: /(\[)[^\]]*/,
          lookbehind: true
        },
        "cl cl-title": /['‘][^'’]*['’]|["“][^"”]*["”](?=\)$)/
      }
    },
    imgref: {
      pattern: /!\[.*?\][ \t]*\[.*?\]/g
    },
    linkref: {
      pattern: /\[.*?\][ \t]*\[.*?\]/g,
      inside: {
        "cl cl-underlined-text md-token--link-text": {
          pattern: /^(\[)[^\]]*(?=\][ \t]*\[)/,
          lookbehind: true
        }
      }
    },
    comment: /<!--[\w\W]*?-->/g,
    url: urlPattern,
    email: emailPattern,
    "strong md-token--strong-text": {
      pattern: /(^|[^\w*])([_\*])\2(?![_\*])[\s\S]*?\2{2}(?=([^\w*]|$))/gm,
      lookbehind: true,
      inside: {
        "cl cl-strong cl-start md-token--syntax": /^([_\*])\1/,
        "cl cl-strong cl-close md-token--syntax": /([_\*])\1$/
      }
    },
    "em md-token--emphasis-text": {
      pattern: /(^|[^\w*])([_\*])(?![_\*])[\s\S]*?\2(?=([^\w*]|$))/gm,
      lookbehind: true,
      inside: {
        "cl cl-em cl-start md-token--syntax": /^[_\*]/,
        "cl cl-em cl-close md-token--syntax": /[_\*]$/
      }
    },
    "del md-token--strike-text": {
      pattern: /(^|[^\w*])(~~)[\s\S]*?\2(?=([^\w*]|$))/gm,
      lookbehind: true,
      inside: {
        "cl md-token--syntax": /~~/,
        "cl-del-text md-token--strike-text": /[^~]+/
      }
    }
  };

  for (let level = 6; level >= 1; level -= 1) {
    const headingKey = `h${level} md-token--heading-text`;
    (grammar[headingKey] as { inside: Grammar }).inside.rest = rest;
  }
  (grammar["h1 alt md-token--heading-text"] as { inside: Grammar }).inside.rest = rest;
  (grammar["h2 alt md-token--heading-text"] as { inside: Grammar }).inside.rest = rest;
  (grammar.table as { inside: Grammar }).inside.rest = rest;
  (grammar["table alt"] as { inside: Grammar }).inside.rest = rest;
  (grammar.p as { inside: Grammar }).inside.rest = rest;
  (grammar.blockquote as { inside: Grammar }).inside.rest = rest;
  (grammar.li as { inside: Grammar }).inside.rest = rest;

  return grammar;
}

export function makeStackeditMarkdownGrammar() {
  if (!cachedMarkdownGrammar) {
    cachedMarkdownGrammar = buildStackeditMarkdownGrammar();
  }

  return cachedMarkdownGrammar;
}

export function bindStackeditEditor(surface: HTMLElement, editor: StackeditEditor) {
  editorSurfaceMap.set(surface, editor);
}

export function unbindStackeditEditor(surface: HTMLElement) {
  editorSurfaceMap.delete(surface);
}

export function getBoundStackeditEditor(surface: HTMLElement) {
  return editorSurfaceMap.get(surface) ?? null;
}

export async function getStackeditEditorFactory() {
  if (!cleditFactoryPromise) {
    cleditFactoryPromise = import("@/lib/vendor/stackedit-cledit").then((module) => {
      const cledit = (module.default ?? module) as CleditFactory;

      if (typeof cledit !== "function") {
        throw new Error("Failed to initialize the StackEdit editor engine.");
      }

      return cledit;
    });
  }

  return cleditFactoryPromise;
}

export async function getStackeditPrism() {
  if (!prismPromise) {
    prismPromise = import("prismjs").then((module) => {
      const prism = (module.default ?? module) as typeof import("prismjs").default;
      // Only highlight the editor. Prism's scheduled document scan would
      // replace the preview's React-owned tokens and invalidate click positions.
      prism.manual = true;
      return prism;
    });
  }

  return prismPromise;
}
