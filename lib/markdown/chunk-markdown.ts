import GithubSlugger from "github-slugger";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

import type { MarkdownChunk } from "./split-markdown";
export * from "./split-markdown";

function findClosingBracket(input: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < input.length) {
      i += 1;
      continue;
    }
    if (ch === "[") {
      depth += 1;
    } else if (ch === "]") {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

/**
 * Strips inline Markdown syntax so heading text matches `hast-util-to-string`
 * output before passing to `GithubSlugger`.
 */
export function stripInlineMarkdownForSlug(input: string): string {
  if (!input) {
    return "";
  }

  let output = "";
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];

    // Backslash escape: \* -> *
    if (ch === "\\" && i + 1 < len && /[\\`*_{}[\]()#+\-.!~|<>]/.test(input[i + 1])) {
      output += input[i + 1];
      i += 2;
      continue;
    }

    // Inline code span: ``code`` or `code`
    if (ch === "`") {
      let tickCount = 1;
      while (i + tickCount < len && input[i + tickCount] === "`") {
        tickCount += 1;
      }
      const closer = "`".repeat(tickCount);
      const closeIndex = input.indexOf(closer, i + tickCount);
      if (closeIndex !== -1 && (closeIndex + tickCount >= len || input[closeIndex + tickCount] !== "`")) {
        let codeText = input.slice(i + tickCount, closeIndex);
        if (codeText.length >= 2 && codeText.startsWith(" ") && codeText.endsWith(" ") && codeText.trim().length > 0) {
          codeText = codeText.slice(1, -1);
        }
        output += codeText;
        i = closeIndex + tickCount;
        continue;
      }
      output += closer;
      i += tickCount;
      continue;
    }

    // Image ![alt](url) -> "" (matches hast-util-to-string for <img>)
    if (ch === "!" && i + 1 < len && input[i + 1] === "[") {
      const closeBracket = findClosingBracket(input, i + 1);
      if (closeBracket !== -1 && closeBracket + 1 < len && input[closeBracket + 1] === "(") {
        const closeParen = input.indexOf(")", closeBracket + 2);
        if (closeParen !== -1) {
          i = closeParen + 1;
          continue;
        }
      }
    }

    // Link [text](url) -> stripInlineMarkdownForSlug(text)
    if (ch === "[") {
      const closeBracket = findClosingBracket(input, i);
      if (closeBracket !== -1 && closeBracket + 1 < len && input[closeBracket + 1] === "(") {
        const closeParen = input.indexOf(")", closeBracket + 2);
        if (closeParen !== -1) {
          output += stripInlineMarkdownForSlug(input.slice(i + 1, closeBracket));
          i = closeParen + 1;
          continue;
        }
      }
    }

    // Autolink <https://...> or inline HTML tag <span ...> / </span>
    if (ch === "<") {
      const closeAngle = input.indexOf(">", i + 1);
      if (closeAngle !== -1) {
        const inner = input.slice(i + 1, closeAngle);
        if (/^(?:https?:\/\/|mailto:)/i.test(inner)) {
          output += inner;
          i = closeAngle + 1;
          continue;
        }
        if (/^\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?\/?$/.test(inner)) {
          i = closeAngle + 1;
          continue;
        }
      }
    }

    // Strikethrough ~~text~~
    if (ch === "~" && i + 1 < len && input[i + 1] === "~") {
      const closeIndex = input.indexOf("~~", i + 2);
      if (closeIndex !== -1) {
        output += stripInlineMarkdownForSlug(input.slice(i + 2, closeIndex));
        i = closeIndex + 2;
        continue;
      }
    }

    // Emphasis / Strong: * or _
    if (ch === "*" || ch === "_") {
      const isUnderscore = ch === "_";
      let run = 1;
      while (i + run < len && input[i + run] === ch && run < 3) {
        run += 1;
      }

      const prevIsWord = i > 0 && /\w/.test(input[i - 1]);
      if (isUnderscore && prevIsWord) {
        output += input.slice(i, i + run);
        i += run;
        continue;
      }

      const marker = ch.repeat(run);
      let searchFrom = i + run;
      let closeIndex = -1;
      while (searchFrom < len) {
        const candidate = input.indexOf(marker, searchFrom);
        if (candidate === -1) {
          break;
        }
        const afterClose = candidate + run;
        const nextIsWord = afterClose < len && /\w/.test(input[afterClose]);
        if (isUnderscore && nextIsWord) {
          searchFrom = candidate + 1;
          continue;
        }
        if (candidate > i + run) {
          closeIndex = candidate;
          break;
        }
        searchFrom = candidate + 1;
      }

      if (closeIndex !== -1) {
        output += stripInlineMarkdownForSlug(input.slice(i + run, closeIndex));
        i = closeIndex + run;
        continue;
      }

      output += marker;
      i += run;
      continue;
    }

    output += ch;
    i += 1;
  }

  return output;
}

type MdastLikeNode = {
  children?: MdastLikeNode[];
  type?: string;
  value?: string;
};

let cachedHeadingParser: { parse: (doc: string) => MdastLikeNode } | undefined;

function getHeadingParser() {
  if (!cachedHeadingParser) {
    cachedHeadingParser = unified().use(remarkParse).use(remarkGfm) as unknown as {
      parse: (doc: string) => MdastLikeNode;
    };
  }
  return cachedHeadingParser;
}

function mdastToHastText(node: MdastLikeNode): string {
  if (node.type === "text" || node.type === "inlineCode") {
    return typeof node.value === "string" ? node.value : "";
  }
  if (node.type === "image" || node.type === "imageReference" || node.type === "html") {
    return "";
  }
  if (node.type === "break") {
    return "\n";
  }
  if (!node.children || node.children.length === 0) {
    return "";
  }
  let out = "";
  for (let i = 0; i < node.children.length; i += 1) {
    out += mdastToHastText(node.children[i]);
  }
  return out;
}

const maxChunkHeadingCacheEntries = 256;
const maxChunkHeadingCachedChars = 32_768;
const chunkPlainHeadingsCache = new Map<string, string[]>();
const headingCandidate = /(?:^|[\t >+*.)-])#{1,6}(?:[ \t]|$)|^[ \t>]*(?:=+|-+)[ \t]*$/m;
const simpleHeading = /^ {0,3}#{1,6}[ \t]+([\p{L}\p{M}\p{N} .,;:!?()，。！？、：；（）'%-]+)$/u;

function extractChunkPlainHeadings(chunkMarkdownText: string): string[] {
  // Only ATX markers and standalone Setext underlines can introduce headings.
  // Ordinary list markers, prose hyphens and code assignments need no extra parse.
  if (!headingCandidate.test(chunkMarkdownText)) {
    return [];
  }

  const cached = chunkPlainHeadingsCache.get(chunkMarkdownText);
  if (cached) {
    chunkPlainHeadingsCache.delete(chunkMarkdownText);
    chunkPlainHeadingsCache.set(chunkMarkdownText, cached);
    return cached;
  }

  const headings: string[] = [];

  function walk(node: MdastLikeNode) {
    if (node.type === "heading") {
      headings.push(mdastToHastText(node));
      return;
    }
    if (node.children) {
      for (let i = 0; i < node.children.length; i += 1) {
        walk(node.children[i]);
      }
    }
  }

  const lineEnd = chunkMarkdownText.indexOf("\n");
  const firstLine = lineEnd < 0 ? chunkMarkdownText : chunkMarkdownText.slice(0, lineEnd);
  const simple = simpleHeading.exec(firstLine);
  if (simple && (lineEnd < 0 || !headingCandidate.test(chunkMarkdownText.slice(lineEnd + 1)))) {
    headings.push(simple[1].trim());
  } else {
    walk(getHeadingParser().parse(chunkMarkdownText));
  }

  if (chunkMarkdownText.length <= maxChunkHeadingCachedChars) {
    if (chunkPlainHeadingsCache.size >= maxChunkHeadingCacheEntries) {
      const oldestKey = chunkPlainHeadingsCache.keys().next().value;
      if (oldestKey !== undefined) {
        chunkPlainHeadingsCache.delete(oldestKey);
      }
    }
    chunkPlainHeadingsCache.set(chunkMarkdownText, headings);
  }

  return headings;
}

/**
 * Computes document-global `GithubSlugger` IDs for every chunk so headings
 * across chunks receive identical `id` and `#href` anchors to single-pass `rehype-slug`.
 */
export function annotateChunkHeadingIds(chunks: MarkdownChunk[]): MarkdownChunk[] {
  if (chunks.length === 0) {
    return chunks;
  }

  const slugger = new GithubSlugger();
  return chunks.map((chunk) => {
    const plainHeadings = extractChunkPlainHeadings(chunk.markdown);
    if (plainHeadings.length === 0) {
      return chunk.headingIdsKey === undefined ? chunk : { ...chunk, headingIdsKey: undefined };
    }

    const ids = plainHeadings.map((text) => slugger.slug(text));
    const headingIdsKey = ids.join("\0");
    if (chunk.headingIdsKey === headingIdsKey) {
      return chunk;
    }
    return {
      ...chunk,
      headingIdsKey
    };
  });
}
