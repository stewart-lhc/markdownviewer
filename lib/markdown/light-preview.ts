export type LightInlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; children: LightInlineNode[] }
  | { type: "em"; children: LightInlineNode[] }
  | { type: "strongEm"; children: LightInlineNode[] }
  | { type: "del"; children: LightInlineNode[] }
  | { type: "code"; value: string }
  | { type: "math"; value: string }
  | { type: "link"; href: string; children: LightInlineNode[] }
  | { type: "image"; alt: string; src: string };

export type LightBlockNode =
  | { type: "heading"; depth: 1 | 2 | 3 | 4 | 5 | 6; id: string; inlines: LightInlineNode[] }
  | { type: "paragraph"; inlines: LightInlineNode[] }
  | {
      type: "list";
      ordered: boolean;
      items: Array<{ checked?: boolean; inlines: LightInlineNode[] }>;
    }
  | { type: "blockquote"; paragraphs: LightInlineNode[][] }
  | { type: "hr" }
  | { type: "table"; headers: LightInlineNode[][]; rows: LightInlineNode[][][] }
  | { type: "code"; language: string; value: string }
  | { type: "mermaid"; value: string; steps: string[] }
  | { type: "math"; value: string };

const allowedProtocols = new Set(["http:", "https:", "mailto:"]);

export function sanitizeMarkdownHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();

  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("#")) {
    return trimmed;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);

    if (allowedProtocols.has(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}

export function sanitizeImageSrc(rawSrc: string): string | null {
  const trimmed = rawSrc.trim();

  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function stripInlineSyntaxForSlug(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_~$]/g, "");
}

function cleanMermaidNodeToken(rawToken: string): string {
  const trimmed = rawToken.trim();
  const bracketMatch = trimmed.match(/^[A-Za-z0-9_.-]+\s*(?:\[\[|\(\[|\{\{|\[\(|\(|\[|\{)(.+?)(?:\]\]|\]\)|\}\}|\)\]|\]|\)|\})$/);

  if (bracketMatch?.[1]) {
    return bracketMatch[1].replace(/^["']|["']$/g, "").trim();
  }

  return trimmed.replace(/^["']|["']$/g, "").trim();
}

export function extractMermaidSteps(source: string): string[] {
  const steps: string[] = [];
  const seen = new Set<string>();
  const lines = source.replace(/\r\n?/g, "\n").split("\n");

  for (const line of lines) {
    const trimmed = line.trim();

    if (
      !trimmed ||
      trimmed.startsWith("%%") ||
      /^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|subgraph|end)\b/i.test(
        trimmed
      )
    ) {
      continue;
    }

    const edgeParts = trimmed.split(/\s*(?:-->|==>|-.->|->)\s*(?:\|[^|]*\|\s*)?/);

    if (edgeParts.length < 2) {
      continue;
    }

    for (const part of edgeParts) {
      const label = cleanMermaidNodeToken(part);

      if (label && !seen.has(label)) {
        seen.add(label);
        steps.push(label);
      }

      if (steps.length >= 6) {
        return steps;
      }
    }
  }

  return steps;
}

export function parseInlineMarkdown(input: string): LightInlineNode[] {
  const nodes: LightInlineNode[] = [];
  const tokenPattern =
    /!\[([^\]]*)\]\(([^)\s]+(?:\s+"[^"]*")?)\)|\[([^\]]+)\]\(([^)\s]+(?:\s+"[^"]*")?)\)|`([^`\n]+)`|\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|~~([^~\n]+)~~|\$([^$\n]+)\$|(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenPattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: "text", value: input.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined && match[2] !== undefined) {
      const rawSrc = match[2].replace(/\s+"[^"]*"$/, "");
      const safeSrc = sanitizeImageSrc(rawSrc);

      if (safeSrc) {
        nodes.push({ type: "image", alt: match[1], src: safeSrc });
      } else {
        nodes.push({ type: "text", value: match[0] });
      }
    } else if (match[3] !== undefined && match[4] !== undefined) {
      const rawHref = match[4].replace(/\s+"[^"]*"$/, "");
      const safeHref = sanitizeMarkdownHref(rawHref);

      if (safeHref) {
        nodes.push({ type: "link", href: safeHref, children: parseInlineMarkdown(match[3]) });
      } else {
        nodes.push({ type: "text", value: match[3] });
      }
    } else if (match[5] !== undefined) {
      nodes.push({ type: "code", value: match[5] });
    } else if (match[6] !== undefined) {
      nodes.push({ type: "strongEm", children: parseInlineMarkdown(match[6]) });
    } else if (match[7] !== undefined || match[8] !== undefined) {
      nodes.push({ type: "strong", children: parseInlineMarkdown(match[7] ?? match[8]) });
    } else if (match[9] !== undefined || match[10] !== undefined) {
      nodes.push({ type: "em", children: parseInlineMarkdown(match[9] ?? match[10]) });
    } else if (match[11] !== undefined) {
      nodes.push({ type: "del", children: parseInlineMarkdown(match[11]) });
    } else if (match[12] !== undefined) {
      nodes.push({ type: "math", value: match[12].trim() });
    } else if (match[13] !== undefined) {
      const safeHref = sanitizeMarkdownHref(match[13]);

      if (safeHref) {
        nodes.push({ type: "link", href: safeHref, children: [{ type: "text", value: match[13] }] });
      } else {
        nodes.push({ type: "text", value: match[13] });
      }
    }

    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < input.length) {
    nodes.push({ type: "text", value: input.slice(lastIndex) });
  }

  return nodes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  let escaped = false;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (ch === "\\") {
      escaped = true;
      continue;
    }

    if (ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += ch;
  }

  cells.push(current.trim());
  return cells;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();

  if (!trimmed.includes("|") && !trimmed.includes("-")) {
    return false;
  }

  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isHrLine(line: string): boolean {
  return /^(?:[-*_]\s*){3,}$/.test(line.trim());
}

function matchListLine(line: string): { ordered: boolean; checked?: boolean; content: string } | null {
  const taskMatch = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);

  if (taskMatch) {
    return {
      ordered: false,
      checked: taskMatch[1].toLowerCase() === "x",
      content: taskMatch[2]
    };
  }

  const unorderedMatch = line.match(/^\s*[-*+]\s+(.*)$/);

  if (unorderedMatch) {
    return { ordered: false, content: unorderedMatch[1] };
  }

  const orderedMatch = line.match(/^\s*\d+[.)]\s+(.*)$/);

  if (orderedMatch) {
    return { ordered: true, content: orderedMatch[1] };
  }

  return null;
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lines[index] ?? "";
  const trimmed = line.trim();

  if (!trimmed) {
    return true;
  }

  if (/^#{1,6}\s+/.test(line)) {
    return true;
  }

  if (/^(`{3,}|~{3,})/.test(trimmed)) {
    return true;
  }

  if (trimmed.startsWith("$$")) {
    return true;
  }

  if (trimmed.startsWith(">")) {
    return true;
  }

  if (isHrLine(line)) {
    return true;
  }

  if (matchListLine(line)) {
    return true;
  }

  if (line.includes("|") && index + 1 < lines.length && isTableSeparatorLine(lines[index + 1] ?? "")) {
    return true;
  }

  return false;
}

export function parseLightMarkdown(markdown: string): LightBlockNode[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: LightBlockNode[] = [];
  const usedHeadingIds = new Map<string, number>();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    // Fenced code blocks
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})(.*)$/);

    if (fenceMatch) {
      const fence = fenceMatch[1];
      const fenceChar = fence[0];
      const fenceLength = fence.length;
      const language = fenceMatch[2].trim().split(/\s+/)[0]?.toLowerCase() ?? "";
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length) {
        const current = lines[index] ?? "";
        const closeMatch = current.trim().match(new RegExp(`^${fenceChar}{${fenceLength},}\\s*$`));

        if (closeMatch) {
          index += 1;
          break;
        }

        codeLines.push(current);
        index += 1;
      }

      const value = codeLines.join("\n");

      if (language === "mermaid") {
        blocks.push({ type: "mermaid", value, steps: extractMermaidSteps(value) });
      } else {
        blocks.push({ type: "code", language: language || "text", value });
      }

      continue;
    }

    // Display math block $$...$$
    if (trimmed.startsWith("$$")) {
      if (trimmed.length > 4 && trimmed.endsWith("$$")) {
        blocks.push({ type: "math", value: trimmed.slice(2, -2).trim() });
        index += 1;
        continue;
      }

      const mathLines: string[] = [];
      const firstLineRemainder = trimmed.slice(2).trim();

      if (firstLineRemainder) {
        mathLines.push(firstLineRemainder);
      }

      index += 1;

      while (index < lines.length) {
        const current = lines[index] ?? "";
        const currentTrimmed = current.trim();

        if (currentTrimmed.endsWith("$$")) {
          const beforeClose = currentTrimmed.slice(0, -2).trim();

          if (beforeClose) {
            mathLines.push(beforeClose);
          }

          index += 1;
          break;
        }

        mathLines.push(current);
        index += 1;
      }

      blocks.push({ type: "math", value: mathLines.join("\n").trim() });
      continue;
    }

    // ATX headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);

    if (headingMatch) {
      const depth = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6;
      const rawText = headingMatch[2];
      const baseSlug = slugifyHeading(stripInlineSyntaxForSlug(rawText)) || "section";
      const count = usedHeadingIds.get(baseSlug) ?? 0;
      usedHeadingIds.set(baseSlug, count + 1);
      const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;

      blocks.push({
        type: "heading",
        depth,
        id,
        inlines: parseInlineMarkdown(rawText)
      });
      index += 1;
      continue;
    }

    // Horizontal rule
    if (isHrLine(line)) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }

    // GFM table
    if (line.includes("|") && index + 1 < lines.length && isTableSeparatorLine(lines[index + 1] ?? "")) {
      const headers = splitTableRow(line).map((cell) => parseInlineMarkdown(cell));
      index += 2;
      const rows: LightInlineNode[][][] = [];

      while (index < lines.length) {
        const rowLine = lines[index] ?? "";

        if (!rowLine.trim() || !rowLine.includes("|")) {
          break;
        }

        const cells = splitTableRow(rowLine);
        const normalized = headers.map((_, colIdx) => parseInlineMarkdown(cells[colIdx] ?? ""));
        rows.push(normalized);
        index += 1;
      }

      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];

      while (index < lines.length) {
        const current = lines[index] ?? "";

        if (!current.trim().startsWith(">")) {
          break;
        }

        quoteLines.push(current.replace(/^\s*>\s?/, ""));
        index += 1;
      }

      const paragraphs: LightInlineNode[][] = [];
      let buffer: string[] = [];

      for (const qLine of quoteLines) {
        if (!qLine.trim()) {
          if (buffer.length > 0) {
            paragraphs.push(parseInlineMarkdown(buffer.join(" ")));
            buffer = [];
          }
        } else {
          buffer.push(qLine.trim());
        }
      }

      if (buffer.length > 0) {
        paragraphs.push(parseInlineMarkdown(buffer.join(" ")));
      }

      blocks.push({ type: "blockquote", paragraphs });
      continue;
    }

    // Lists
    const firstList = matchListLine(line);

    if (firstList) {
      const ordered = firstList.ordered;
      const items: Array<{ checked?: boolean; inlines: LightInlineNode[] }> = [];

      while (index < lines.length) {
        const current = lines[index] ?? "";
        const listMatch = matchListLine(current);

        if (!listMatch || listMatch.ordered !== ordered) {
          break;
        }

        items.push({
          ...(listMatch.checked !== undefined ? { checked: listMatch.checked } : {}),
          inlines: parseInlineMarkdown(listMatch.content)
        });
        index += 1;
      }

      blocks.push({ type: "list", ordered, items });
      continue;
    }

    // Paragraph
    const paragraphLines: string[] = [trimmed];
    index += 1;

    while (index < lines.length && !isBlockStart(lines, index)) {
      paragraphLines.push((lines[index] ?? "").trim());
      index += 1;
    }

    blocks.push({
      type: "paragraph",
      inlines: parseInlineMarkdown(paragraphLines.join(" "))
    });
  }

  return blocks;
}
