import GithubSlugger from "github-slugger";

export type ExtractedHeading = {
  depth: number;
  id: string;
  text: string;
};

const atxHeadingPattern = /^[ \t]{0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/;
const setextUnderlinePattern = /^[ \t]{0,3}(=+|-+)[ \t]*$/;
const fenceOpenPattern = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/;

const maxHeadingCacheEntries = 8;
const maxHeadingCachedChars = 524_288;
const headingCache = new Map<string, ExtractedHeading[]>();

function readNextLine(markdown: string, offset: number): { line: string; nextOffset: number } {
  const nlIndex = markdown.indexOf("\n", offset);
  const rawEnd = nlIndex === -1 ? markdown.length : nlIndex;
  const cleanEnd = rawEnd > offset && markdown.charCodeAt(rawEnd - 1) === 13 ? rawEnd - 1 : rawEnd;
  return {
    line: markdown.slice(offset, cleanEnd),
    nextOffset: nlIndex === -1 ? -1 : nlIndex + 1
  };
}

function matchFenceOpen(line: string): { char: string; length: number } | null {
  const match = line.match(fenceOpenPattern);
  if (!match) {
    return null;
  }
  const marker = match[1];
  const info = match[2] ?? "";
  if (marker[0] === "`" && info.includes("`")) {
    return null;
  }
  return { char: marker[0], length: marker.length };
}

function isFenceClose(line: string, fence: { char: string; length: number }): boolean {
  const trimmed = line.trimStart();
  const leading = line.length - trimmed.length;
  if (leading > 3 || line[0] === "\t") {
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

export function extractHeadings(markdown: string): ExtractedHeading[] {
  if (!markdown) {
    return [];
  }

  const cached = headingCache.get(markdown);
  if (cached) {
    headingCache.delete(markdown);
    headingCache.set(markdown, cached);
    return cached.slice();
  }

  const headings: ExtractedHeading[] = [];
  const slugger = new GithubSlugger();
  const len = markdown.length;

  let offset = 0;
  let isFirstLine = true;
  let fence: { char: string; length: number } | null = null;
  let inMath = false;

  while (offset !== -1 && offset <= len) {
    const current = readNextLine(markdown, offset);
    const line = isFirstLine ? current.line.replace(/^\uFEFF/, "") : current.line;
    isFirstLine = false;
    offset = current.nextOffset;

    if (fence) {
      if (isFenceClose(line, fence)) {
        fence = null;
      }
      continue;
    }

    if (inMath) {
      if (line.trim().endsWith("$$")) {
        inMath = false;
      }
      continue;
    }

    const openedFence = matchFenceOpen(line);
    if (openedFence) {
      fence = openedFence;
      continue;
    }

    const trimmedLine = line.trim();
    if (trimmedLine.startsWith("$$")) {
      const afterOpen = trimmedLine.slice(2).trim();
      if (!(afterOpen.length > 0 && afterOpen.endsWith("$$"))) {
        inMath = true;
      }
      continue;
    }

    const atxMatch = line.match(atxHeadingPattern);
    if (atxMatch) {
      const text = atxMatch[2].trim();

      headings.push({
        depth: atxMatch[1].length,
        text,
        id: slugger.slug(text)
      });
      continue;
    }

    if (trimmedLine && offset !== -1 && offset <= len) {
      const next = readNextLine(markdown, offset);
      const setextMatch = next.line.match(setextUnderlinePattern);
      if (setextMatch) {
        const text = trimmedLine;

        headings.push({
          depth: setextMatch[1][0] === "=" ? 1 : 2,
          text,
          id: slugger.slug(text)
        });
        offset = next.nextOffset;
      }
    }
  }

  if (len <= maxHeadingCachedChars) {
    if (headingCache.size >= maxHeadingCacheEntries) {
      const oldestKey = headingCache.keys().next().value;
      if (oldestKey !== undefined) {
        headingCache.delete(oldestKey);
      }
    }
    headingCache.set(markdown, headings);
  }

  return headings.slice();
}
