import { commonTextEdges } from "./text-change";

export type MarkdownChunk = {
  endLine: number;
  headingIdsKey?: string;
  markdown: string;
  startLine: number;
};

export type ChunkMarkdownOptions = {
  maxBlocksPerChunk?: number;
  maxCharsPerChunk?: number;
};

const defaultMaxBlocksPerChunk = 6;
const defaultMaxCharsPerChunk = 4096;

const fenceOpenPattern = /^[ ]{0,3}(`{3,}|~{3,})(.*)$/;
const listFenceOpenPattern = /^[ ]{0,12}(`{3,}|~{3,})(.*)$/;
const referenceDefinitionPattern = /^[ ]{0,3}\[[^\]]+\]:/;
const htmlContainerTagPattern =
  /^[ ]{0,3}<(\/?)(pre|script|style|textarea|details|div|section|article|aside|header|footer|main|nav|table|figure|blockquote|ul|ol|dl|form|fieldset|address)\b([^>]*)>/i;
const thematicBreakPattern = /^[ ]{0,3}(?:(\*[ \t]*){3,}|(-[ \t]*){3,}|(_[ \t]*){3,})$/;
const unorderedListItemPattern = /^[ ]{0,3}[-*+](?:[ \t]+|$)/;
const orderedListItemPattern = /^[ ]{0,3}\d{1,9}[.)](?:[ \t]+|$)/;
const atxHeadingPattern = /^[ ]{0,3}(#{1,6})(?:[ \t]+(.*)|[ \t]*)$/;
const setextUnderlinePattern = /^[ ]{0,3}(=+|-+)[ \t]*$/;
const indentedCodePattern = /^(?:[ ]{4,}|\t)\S/;
const listContinuationIndentPattern = /^(?:[ ]{2,}|\t)\S/;

type FenceState = {
  char: string;
  length: number;
};

function isSliceBlank(source: string, start: number, end: number): boolean {
  for (let idx = start; idx < end; idx += 1) {
    const code = source.charCodeAt(idx);
    if (code !== 32 && code !== 9) {
      if (code > 127 || code === 11 || code === 12) {
        return source.slice(start, end).trim().length === 0;
      }
      return false;
    }
  }
  return true;
}

function matchFenceOpen(line: string, allowListIndent: boolean): FenceState | null {
  const match = line.match(allowListIndent ? listFenceOpenPattern : fenceOpenPattern);
  if (!match) {
    return null;
  }

  const marker = match[1];
  const info = match[2] ?? "";
  if (marker[0] === "`" && info.includes("`")) {
    return null;
  }

  return {
    char: marker[0],
    length: marker.length
  };
}

function isFenceClose(line: string, fence: FenceState, allowListIndent: boolean): boolean {
  const trimmed = line.trimStart();
  const leadingSpaces = line.length - trimmed.length;
  const maxIndent = allowListIndent ? 12 : 3;
  if (leadingSpaces > maxIndent || (line.includes("\t") && leadingSpaces === 0 && line[0] === "\t")) {
    return false;
  }

  let count = 0;
  while (count < trimmed.length && trimmed[count] === fence.char) {
    count += 1;
  }

  if (count < fence.length) {
    return false;
  }

  for (let i = count; i < trimmed.length; i += 1) {
    if (trimmed[i] !== " " && trimmed[i] !== "\t") {
      return false;
    }
  }

  return true;
}

function startsMathBlock(line: string, allowListIndent: boolean): { opened: boolean; closedOnSameLine: boolean } {
  const trimmed = line.trim();
  if (!trimmed.startsWith("$$")) {
    return { opened: false, closedOnSameLine: false };
  }

  const leadingSpaces = line.length - line.trimStart().length;
  if (!allowListIndent && (leadingSpaces > 3 || line[0] === "\t")) {
    return { opened: false, closedOnSameLine: false };
  }

  const afterOpen = trimmed.slice(2).trim();
  if (afterOpen.length > 0 && afterOpen.endsWith("$$")) {
    return { opened: true, closedOnSameLine: true };
  }

  return { opened: true, closedOnSameLine: false };
}

function closesMathBlock(line: string): boolean {
  return line.trim().endsWith("$$");
}

function isThematicBreak(line: string): boolean {
  return thematicBreakPattern.test(line);
}

function matchListKind(line: string): "ordered" | "unordered" | null {
  if (isThematicBreak(line)) {
    return null;
  }
  if (unorderedListItemPattern.test(line)) {
    return "unordered";
  }
  if (orderedListItemPattern.test(line)) {
    return "ordered";
  }
  return null;
}

function forEachLine(
  markdown: string,
  visitor: (line: string, lineNumber: number, startOffset: number, endOffset: number) => boolean | void
) {
  let start = 0;
  let lineNumber = 1;
  const len = markdown.length;

  while (start <= len) {
    const nlIndex = markdown.indexOf("\n", start);
    const rawEnd = nlIndex === -1 ? len : nlIndex;
    const cleanEnd = rawEnd > start && markdown.charCodeAt(rawEnd - 1) === 13 ? rawEnd - 1 : rawEnd;
    const line = markdown.slice(start, cleanEnd);

    if (visitor(line, lineNumber, start, rawEnd) === false) {
      return;
    }

    if (nlIndex === -1) {
      break;
    }
    start = nlIndex + 1;
    lineNumber += 1;
  }
}

let lastFullDocInput: string | undefined;
let lastFullDocResult = false;

/**
 * Returns true when the Markdown document uses cross-block constructs
 * (reference link definitions, footnotes, or multi-block/unclosed raw HTML
 * containers) that require single-pass full-document parsing for 100% GFM fidelity.
 */
export function shouldUseFullDocumentPipeline(markdown: string): boolean {
  if (!markdown) {
    return false;
  }

  if (markdown === lastFullDocInput) {
    return lastFullDocResult;
  }

  // Fast O(N) C++ indexOf precheck: skip line-by-line scanning when none of the
  // cross-block trigger delimiters appear anywhere in the document.
  if (!markdown.includes("[^") && !markdown.includes("]:") && !markdown.includes("<")) {
    lastFullDocInput = markdown;
    lastFullDocResult = false;
    return false;
  }

  let fence: FenceState | null = null;
  let inMath = false;
  let inHtmlComment = false;
  const htmlTagStack: string[] = [];
  let requiresFullDoc = false;

  forEachLine(markdown, (line) => {
    if (fence) {
      if (isFenceClose(line, fence, true)) {
        fence = null;
      }
      return;
    }

    if (inMath) {
      if (closesMathBlock(line)) {
        inMath = false;
      }
      return;
    }

    if (inHtmlComment) {
      if (line.includes("-->")) {
        inHtmlComment = false;
      }
      return;
    }

    const openedFence = matchFenceOpen(line, false);
    if (openedFence) {
      fence = openedFence;
      return;
    }

    const math = startsMathBlock(line, false);
    if (math.opened) {
      if (!math.closedOnSameLine) {
        inMath = true;
      }
      return;
    }

    if (line.includes("[^")) {
      requiresFullDoc = true;
      return false;
    }

    if (line.includes("]:") && referenceDefinitionPattern.test(line)) {
      requiresFullDoc = true;
      return false;
    }

    if (line.includes("<")) {
      const trimmed = line.trimStart();
      if (trimmed.length > 0 && trimmed.charCodeAt(0) === 60) {
        if (/^[ ]{0,3}<!--/.test(line)) {
          if (!line.includes("-->")) {
            inHtmlComment = true;
            requiresFullDoc = true;
            return false;
          }
          return;
        }

        const tagMatch = line.match(htmlContainerTagPattern);
        if (tagMatch) {
          const isClosing = tagMatch[1] === "/";
          const tagName = tagMatch[2].toLowerCase();
          const attrs = tagMatch[3] ?? "";
          const selfClosing = attrs.trimEnd().endsWith("/");

          if (!selfClosing) {
            if (isClosing) {
              if (htmlTagStack.length === 0 || htmlTagStack[htmlTagStack.length - 1] !== tagName) {
                requiresFullDoc = true;
                return false;
              }
              htmlTagStack.pop();
            } else {
              const closeTagRegex = new RegExp(`</${tagName}\\s*>`, "i");
              if (!closeTagRegex.test(line.slice(tagMatch[0].length))) {
                htmlTagStack.push(tagName);
                requiresFullDoc = true;
                return false;
              }
            }
          }
        }
      }
    }
  });

  const result = requiresFullDoc || inHtmlComment || htmlTagStack.length > 0;
  lastFullDocInput = markdown;
  lastFullDocResult = result;
  return result;
}

type ChunkCacheEntry = {
  chunks: MarkdownChunk[];
  endOffsets: number[];
  maxBlocks: number;
  maxChars: number;
  source: string;
  startOffsets: number[];
};

const maxChunkCacheEntries = 2;
const chunkCache: ChunkCacheEntry[] = [];

function findMatchingSuffixChunkIndex(startOffsets: number[], targetOffset: number): number {
  let lo = 0;
  let hi = startOffsets.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const val = startOffsets[mid];
    if (val === targetOffset) {
      return mid;
    }
    if (val < targetOffset) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return -1;
}

/**
 * Splits a Markdown document into top-level block chunks (~1-6 blocks / ~4 KB)
 * in a single O(N) pass without splitting the whole document into a line array,
 * while keeping multi-line blocks (fences, display math, loose lists, Setext
 * headings, blockquotes, tables, indented code) intact and reusing unchanged
 * prefix/suffix chunks across edits.
 */
export function chunkMarkdown(markdown: string, options?: ChunkMarkdownOptions): MarkdownChunk[] {
  if (!markdown) {
    return [];
  }

  const maxBlocks = Math.max(1, options?.maxBlocksPerChunk ?? defaultMaxBlocksPerChunk);
  const maxChars = Math.max(256, options?.maxCharsPerChunk ?? defaultMaxCharsPerChunk);

  const source = markdown.includes("\r") ? markdown.replace(/\r\n?/g, "\n") : markdown;
  const totalLen = source.length;

  let prevEntry: ChunkCacheEntry | undefined;
  for (let c = 0; c < chunkCache.length; c += 1) {
    const entry = chunkCache[c];
    if (entry.maxBlocks === maxBlocks && entry.maxChars === maxChars) {
      if (entry.source === source) {
        return entry.chunks;
      }
      prevEntry = entry;
    }
  }

  const chunks: MarkdownChunk[] = [];
  const startOffsets: number[] = [];
  const endOffsets: number[] = [];

  let pos = 0;
  let lineNum = 1;

  // Compute common prefix/suffix against previous cached document for incremental chunk reuse.
  let editEndInPrev = -1;
  let editEndInCurr = -1;
  let deltaChars = 0;
  let canReuseSuffix = false;

  if (prevEntry && prevEntry.chunks.length > 0) {
    const prevSource = prevEntry.source;
    const { prefix: prefixLen, suffix: suffixLen } = commonTextEdges(prevSource, source);

    editEndInPrev = prevSource.length - suffixLen;
    editEndInCurr = totalLen - suffixLen;
    deltaChars = totalLen - prevSource.length;
    canReuseSuffix = suffixLen > 0;

    // Reuse prefix chunks leaving a 1-chunk safety margin before the edit offset.
    let safePrefixCount = 0;
    while (
      safePrefixCount + 1 < prevEntry.chunks.length &&
      prevEntry.endOffsets[safePrefixCount + 1] < prefixLen
    ) {
      safePrefixCount += 1;
    }

    if (safePrefixCount > 0) {
      for (let k = 0; k < safePrefixCount; k += 1) {
        chunks.push(prevEntry.chunks[k]);
        startOffsets.push(prevEntry.startOffsets[k]);
        endOffsets.push(prevEntry.endOffsets[k]);
      }
      pos = prevEntry.startOffsets[safePrefixCount];
      lineNum = prevEntry.chunks[safePrefixCount].startLine;
    }
  }

  // Skip leading blank lines if starting from 0.
  if (pos === 0) {
    while (pos < totalLen) {
      const nl = source.indexOf("\n", pos);
      const lineEnd = nl === -1 ? totalLen : nl;
      if (!isSliceBlank(source, pos, lineEnd)) {
        break;
      }
      if (nl === -1) {
        pos = totalLen;
        break;
      }
      pos = nl + 1;
      lineNum += 1;
    }

    if (pos >= totalLen) {
      return [];
    }
  }

  let chunkStartOffset = pos;
  let chunkEndOffset = pos;
  let chunkStartLine = lineNum;
  let chunkEndLine = lineNum;
  let chunkBlockCount = 0;
  let hasContentInChunk = false;

  let fence: FenceState | null = null;
  let inMath = false;
  let inHtmlComment = false;
  let inListKind: "ordered" | "unordered" | null = null;
  let unorderedListIndent = 0;
  let unorderedListIsLoose = false;
  let unorderedListCheckedPureTight = false;
  let inIndentedCode = false;
  let prevWasBlank = true;

  function isTightUnorderedListAhead(startPos: number): boolean {
    let scanPos = startPos;
    let scanFence: FenceState | null = null;
    let scanMath = false;
    let scanComment = false;

    while (scanPos < totalLen) {
      const scanNl = source.indexOf("\n", scanPos);
      const scanEnd = scanNl === -1 ? totalLen : scanNl;
      const scanNextPos = scanNl === -1 ? totalLen : scanNl + 1;
      const scanBlank = isSliceBlank(source, scanPos, scanEnd);

      if (scanBlank) {
        if (scanFence || scanMath || scanComment) {
          scanPos = scanNextPos;
          continue;
        }

        // Find next non-blank line to see whether this blank line is inside the list or ends it.
        let peekPos = scanNextPos;
        let peekLine: string | null = null;
        while (peekPos < totalLen) {
          const peekNl = source.indexOf("\n", peekPos);
          const peekEnd = peekNl === -1 ? totalLen : peekNl;
          if (!isSliceBlank(source, peekPos, peekEnd)) {
            peekLine = source.slice(peekPos, peekEnd);
            break;
          }
          if (peekNl === -1) {
            break;
          }
          peekPos = peekNl + 1;
        }

        if (peekLine === null) {
          return true;
        }

        const peekListKind = matchListKind(peekLine);
        if (peekListKind === "unordered" || listContinuationIndentPattern.test(peekLine)) {
          // A blank line followed by another list item or indented continuation makes the list loose!
          return false;
        }

        return true;
      }

      const scanLine = source.slice(scanPos, scanEnd);
      if (scanFence) {
        if (isFenceClose(scanLine, scanFence, true)) {
          scanFence = null;
        }
        scanPos = scanNextPos;
        continue;
      }
      if (scanMath) {
        if (closesMathBlock(scanLine)) {
          scanMath = false;
        }
        scanPos = scanNextPos;
        continue;
      }
      if (scanComment) {
        if (scanLine.includes("-->")) {
          scanComment = false;
        }
        scanPos = scanNextPos;
        continue;
      }

      const opened = matchFenceOpen(scanLine, true);
      if (opened) {
        scanFence = opened;
        scanPos = scanNextPos;
        continue;
      }
      const math = startsMathBlock(scanLine, true);
      if (math.opened) {
        if (!math.closedOnSameLine) {
          scanMath = true;
        }
        scanPos = scanNextPos;
        continue;
      }
      if (/^[ ]{0,3}<!--/.test(scanLine) && !scanLine.includes("-->")) {
        scanComment = true;
        scanPos = scanNextPos;
        continue;
      }

      const nextListKind = matchListKind(scanLine);
      if (nextListKind === "ordered") {
        return true;
      }
      if (
        nextListKind === null &&
        !listContinuationIndentPattern.test(scanLine) &&
        !/^[ ]{0,3}>/.test(scanLine) &&
        (isThematicBreak(scanLine) || atxHeadingPattern.test(scanLine))
      ) {
        return true;
      }

      scanPos = scanNextPos;
    }

    return true;
  }

  function trySpliceSuffixChunks(resumeOffset: number, resumeLine: number): boolean {
    if (!canReuseSuffix || !prevEntry || resumeOffset <= editEndInCurr + 1) {
      return false;
    }
    const prevTargetOffset = resumeOffset - deltaChars;
    if (prevTargetOffset <= editEndInPrev + 1) {
      return false;
    }
    const suffixIdx = findMatchingSuffixChunkIndex(prevEntry.startOffsets, prevTargetOffset);
    if (suffixIdx === -1) {
      return false;
    }
    const deltaLines = resumeLine - prevEntry.chunks[suffixIdx].startLine;
    for (let m = suffixIdx; m < prevEntry.chunks.length; m += 1) {
      const prevChunk = prevEntry.chunks[m];
      chunks.push(
        deltaLines === 0
          ? prevChunk
          : {
              markdown: prevChunk.markdown,
              startLine: prevChunk.startLine + deltaLines,
              endLine: prevChunk.endLine + deltaLines
            }
      );
      startOffsets.push(prevEntry.startOffsets[m] + deltaChars);
      endOffsets.push(prevEntry.endOffsets[m] + deltaChars);
    }
    return true;
  }

  function flushChunk() {
    if (!hasContentInChunk) {
      return;
    }

    chunks.push({
      markdown: source.slice(chunkStartOffset, chunkEndOffset),
      startLine: chunkStartLine,
      endLine: chunkEndLine
    });
    startOffsets.push(chunkStartOffset);
    endOffsets.push(chunkEndOffset);

    hasContentInChunk = false;
    chunkBlockCount = 0;
  }

  while (pos < totalLen) {
    const nl = source.indexOf("\n", pos);
    const lineEnd = nl === -1 ? totalLen : nl;
    const nextPos = nl === -1 ? totalLen : nl + 1;
    const isBlank = isSliceBlank(source, pos, lineEnd);

    if (isBlank) {
      if (fence || inMath || inHtmlComment) {
        if (!hasContentInChunk) {
          chunkStartOffset = pos;
          chunkStartLine = lineNum;
          hasContentInChunk = true;
          chunkBlockCount = 1;
        }
        chunkEndOffset = lineEnd;
        chunkEndLine = lineNum;
        prevWasBlank = false;
        pos = nextPos;
        lineNum += 1;
        continue;
      }

      // Look ahead to next non-blank line in O(1) amortized time.
      let scanPos = nextPos;
      let scanLine = lineNum + 1;
      let nextNonBlankStart = -1;
      let nextNonBlankEnd = -1;
      let nextNonBlankLine = scanLine;

      while (scanPos < totalLen) {
        const scanNl = source.indexOf("\n", scanPos);
        const scanEnd = scanNl === -1 ? totalLen : scanNl;
        if (!isSliceBlank(source, scanPos, scanEnd)) {
          nextNonBlankStart = scanPos;
          nextNonBlankEnd = scanEnd;
          nextNonBlankLine = scanLine;
          break;
        }
        if (scanNl === -1) {
          break;
        }
        scanPos = scanNl + 1;
        scanLine += 1;
      }

      if (nextNonBlankStart === -1) {
        // Trailing blank lines at EOF.
        break;
      }

      const nextLine = source.slice(nextNonBlankStart, nextNonBlankEnd);
      let staysInSameBlock = false;

      if (inListKind !== null) {
        const nextListKind = matchListKind(nextLine);
        if (nextListKind === inListKind || listContinuationIndentPattern.test(nextLine)) {
          staysInSameBlock = true;
          if (inListKind === "unordered") {
            unorderedListIsLoose = true;
          }
        } else {
          inListKind = null;
          unorderedListIsLoose = false;
          unorderedListCheckedPureTight = false;
        }
      } else if (inIndentedCode && indentedCodePattern.test(nextLine)) {
        staysInSameBlock = true;
      } else {
        inIndentedCode = false;
      }

      if (staysInSameBlock) {
        chunkEndOffset = nextNonBlankStart - 1;
        chunkEndLine = nextNonBlankLine - 1;
        prevWasBlank = true;
        pos = nextNonBlankStart;
        lineNum = nextNonBlankLine;
        continue;
      }

      // Safe top-level block boundary!
      const chunkCharCount = chunkEndOffset - chunkStartOffset;
      // Start sections at stable boundaries so inserting a paragraph cannot
      // regroup the rest of a long document.
      if (hasContentInChunk && (
        chunkBlockCount >= maxBlocks || chunkCharCount >= maxChars || atxHeadingPattern.test(nextLine)
      )) {
        flushChunk();
        chunkStartOffset = nextNonBlankStart;
        chunkStartLine = nextNonBlankLine;

        if (trySpliceSuffixChunks(nextNonBlankStart, nextNonBlankLine)) {
          pos = totalLen;
          break;
        }
      } else if (hasContentInChunk) {
        chunkEndOffset = nextNonBlankStart - 1;
        chunkEndLine = nextNonBlankLine - 1;
      } else {
        chunkStartOffset = nextNonBlankStart;
        chunkStartLine = nextNonBlankLine;
      }

      prevWasBlank = true;
      pos = nextNonBlankStart;
      lineNum = nextNonBlankLine;
      continue;
    }

    const line = source.slice(pos, lineEnd);

    if (fence) {
      if (!hasContentInChunk) {
        chunkStartOffset = pos;
        chunkStartLine = lineNum;
        hasContentInChunk = true;
        chunkBlockCount = 1;
      }
      chunkEndOffset = lineEnd;
      chunkEndLine = lineNum;

      if (isFenceClose(line, fence, inListKind !== null)) {
        fence = null;
      }
      prevWasBlank = false;
      pos = nextPos;
      lineNum += 1;
      continue;
    }

    if (inMath) {
      if (!hasContentInChunk) {
        chunkStartOffset = pos;
        chunkStartLine = lineNum;
        hasContentInChunk = true;
        chunkBlockCount = 1;
      }
      chunkEndOffset = lineEnd;
      chunkEndLine = lineNum;

      if (closesMathBlock(line)) {
        inMath = false;
      }
      prevWasBlank = false;
      pos = nextPos;
      lineNum += 1;
      continue;
    }

    if (inHtmlComment) {
      if (!hasContentInChunk) {
        chunkStartOffset = pos;
        chunkStartLine = lineNum;
        hasContentInChunk = true;
        chunkBlockCount = 1;
      }
      chunkEndOffset = lineEnd;
      chunkEndLine = lineNum;

      if (line.includes("-->")) {
        inHtmlComment = false;
      }
      prevWasBlank = false;
      pos = nextPos;
      lineNum += 1;
      continue;
    }

    const openedFence = matchFenceOpen(line, inListKind !== null);
    if (openedFence) {
      if (prevWasBlank && inListKind === null) {
        chunkBlockCount += 1;
      }
      if (!hasContentInChunk) {
        chunkStartOffset = pos;
        chunkStartLine = lineNum;
        hasContentInChunk = true;
        if (chunkBlockCount === 0) {
          chunkBlockCount = 1;
        }
      }
      fence = openedFence;
      inIndentedCode = false;
      chunkEndOffset = lineEnd;
      chunkEndLine = lineNum;
      prevWasBlank = false;
      pos = nextPos;
      lineNum += 1;
      continue;
    }

    const math = startsMathBlock(line, inListKind !== null);
    if (math.opened) {
      if (prevWasBlank && inListKind === null) {
        chunkBlockCount += 1;
      }
      if (!hasContentInChunk) {
        chunkStartOffset = pos;
        chunkStartLine = lineNum;
        hasContentInChunk = true;
        if (chunkBlockCount === 0) {
          chunkBlockCount = 1;
        }
      }
      if (!math.closedOnSameLine) {
        inMath = true;
      }
      inIndentedCode = false;
      chunkEndOffset = lineEnd;
      chunkEndLine = lineNum;
      prevWasBlank = false;
      pos = nextPos;
      lineNum += 1;
      continue;
    }

    if (/^[ ]{0,3}<!--/.test(line) && !line.includes("-->")) {
      if (prevWasBlank && inListKind === null) {
        chunkBlockCount += 1;
      }
      if (!hasContentInChunk) {
        chunkStartOffset = pos;
        chunkStartLine = lineNum;
        hasContentInChunk = true;
        if (chunkBlockCount === 0) {
          chunkBlockCount = 1;
        }
      }
      inHtmlComment = true;
      inIndentedCode = false;
      chunkEndOffset = lineEnd;
      chunkEndLine = lineNum;
      prevWasBlank = false;
      pos = nextPos;
      lineNum += 1;
      continue;
    }

    // If a chunk grew very large without blank lines, split cleanly right before an ATX heading
    // (when not inside a list or indented code block).
    if (
      hasContentInChunk &&
      chunkEndOffset - chunkStartOffset >= maxChars * 2 &&
      inListKind === null &&
      !inIndentedCode &&
      atxHeadingPattern.test(line)
    ) {
      flushChunk();
      chunkStartOffset = pos;
      chunkStartLine = lineNum;
    }

    const listKind = matchListKind(line);
    if (
      hasContentInChunk &&
      inListKind === "unordered" &&
      listKind === "unordered" &&
      !unorderedListIsLoose &&
      !inIndentedCode
    ) {
      const leadingSpaces = line.length - line.trimStart().length;
      if (
        leadingSpaces <= unorderedListIndent &&
        (chunkEndOffset - chunkStartOffset >= maxChars || lineNum - chunkStartLine >= 40)
      ) {
        if (!unorderedListCheckedPureTight) {
          if (isTightUnorderedListAhead(pos)) {
            unorderedListCheckedPureTight = true;
          } else {
            unorderedListIsLoose = true;
          }
        }
        if (!unorderedListIsLoose) {
          flushChunk();
          chunkStartOffset = pos;
          chunkStartLine = lineNum;
          if (trySpliceSuffixChunks(pos, lineNum)) {
            pos = totalLen;
            break;
          }
        }
      }
    }

    if (!hasContentInChunk) {
      chunkStartOffset = pos;
      chunkStartLine = lineNum;
      hasContentInChunk = true;
      chunkBlockCount = 1;
    } else if (prevWasBlank && inListKind === null) {
      chunkBlockCount += 1;
    }

    if (listKind !== null) {
      if (listKind === "unordered" && inListKind !== "unordered") {
        unorderedListIndent = line.length - line.trimStart().length;
        unorderedListIsLoose = false;
        unorderedListCheckedPureTight = false;
      } else if (listKind !== inListKind) {
        unorderedListIsLoose = false;
        unorderedListCheckedPureTight = false;
      }
      inListKind = listKind;
      inIndentedCode = false;
    } else if (inListKind !== null) {
      if (!listContinuationIndentPattern.test(line) && !/^[ ]{0,3}>/.test(line)) {
        if (isThematicBreak(line) || atxHeadingPattern.test(line)) {
          inListKind = null;
          unorderedListIsLoose = false;
          unorderedListCheckedPureTight = false;
        }
      }
    } else if (prevWasBlank && indentedCodePattern.test(line)) {
      inIndentedCode = true;
    } else if (!indentedCodePattern.test(line)) {
      inIndentedCode = false;
    }

    chunkEndOffset = lineEnd;
    chunkEndLine = lineNum;
    prevWasBlank = false;
    pos = nextPos;
    lineNum += 1;
  }

  flushChunk();

  if (chunkCache.length >= maxChunkCacheEntries) {
    chunkCache.shift();
  }
  chunkCache.push({
    chunks,
    endOffsets,
    maxBlocks,
    maxChars,
    source,
    startOffsets
  });

  return chunks;
}
