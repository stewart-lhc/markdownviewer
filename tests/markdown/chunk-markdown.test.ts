import { render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import {
  annotateChunkHeadingIds,
  chunkMarkdown,
  shouldUseFullDocumentPipeline
} from "@/lib/markdown/chunk-markdown";

describe("chunkMarkdown", () => {
  it("returns empty for empty or whitespace-only inputs", () => {
    expect(chunkMarkdown("")).toEqual([]);
    expect(chunkMarkdown("   \n\n  \n")).toEqual([]);
  });

  it("keeps fenced code blocks, display math, Setext headings, tables, blockquotes, and loose lists intact", () => {
    const doc = [
      "",
      "Setext Title",
      "============",
      "",
      "```ts",
      "const a = 1;",
      "",
      "# not-a-heading",
      "const b = 2;",
      "```",
      "",
      "$$",
      "x = 1",
      "",
      "y = 2",
      "$$",
      "",
      "1. First item",
      "",
      "   Continued paragraph in first item",
      "",
      "2. Second item",
      "",
      "| Col A | Col B |",
      "| --- | --- |",
      "| 1 | 2 |",
      "",
      "> Quote line 1",
      ">",
      "> Quote line 2"
    ].join("\n");

    const chunks = chunkMarkdown(doc, { maxBlocksPerChunk: 1, maxCharsPerChunk: 256 });

    expect(chunks).toHaveLength(6);
    expect(chunks[0]).toMatchObject({
      startLine: 2,
      endLine: 3,
      markdown: "Setext Title\n============"
    });
    expect(chunks[1].markdown).toContain("# not-a-heading");
    expect(chunks[1].markdown).toContain("const b = 2;");
    expect(chunks[1].startLine).toBe(5);
    expect(chunks[1].endLine).toBe(10);
    expect(chunks[2].markdown).toBe("$$\nx = 1\n\ny = 2\n$$");
    expect(chunks[2].startLine).toBe(12);
    expect(chunks[2].endLine).toBe(16);
    expect(chunks[3].markdown).toContain("1. First item");
    expect(chunks[3].markdown).toContain("2. Second item");
    expect(chunks[4].markdown).toContain("| Col A | Col B |");
    expect(chunks[5].markdown).toContain("> Quote line 2");
  });

  it("tracks exact 1-based startLine and endLine across CRLF documents", () => {
    const doc = "First\r\n\r\nSecond\r\nThird\r\n\r\nFourth\r\n";
    const chunks = chunkMarkdown(doc, { maxBlocksPerChunk: 1, maxCharsPerChunk: 256 });

    expect(chunks).toEqual([
      { markdown: "First", startLine: 1, endLine: 1 },
      { markdown: "Second\nThird", startLine: 3, endLine: 4 },
      { markdown: "Fourth", startLine: 6, endLine: 6 }
    ]);
  });

  it("detects cross-block constructs for full-document fallback while ignoring fenced code", () => {
    expect(shouldUseFullDocumentPipeline("# Heading\n\nParagraph text.")).toBe(false);
    expect(shouldUseFullDocumentPipeline("```\n[ref]: https://example.com\n[^1]: note\n<div>\n```")).toBe(false);
    expect(shouldUseFullDocumentPipeline("[ref]: https://example.com")).toBe(true);
    expect(shouldUseFullDocumentPipeline("See footnote[^1].\n\n[^1]: Detail")).toBe(true);
    expect(shouldUseFullDocumentPipeline("<div>\n\nInner markdown\n\n</div>")).toBe(true);
    expect(shouldUseFullDocumentPipeline("<!-- unclosed comment\nnext line")).toBe(true);
    expect(shouldUseFullDocumentPipeline("<!-- single line -->\n\nParagraph")).toBe(false);
  });

  it("matches single-pass rehype-slug heading IDs across chunks with duplicate and formatted headings", () => {
    const chunkedDoc = [
      "# Overview",
      "",
      "## **Bold** & `Code` [Link](https://example.com)",
      "",
      "```md",
      "# Overview",
      "```",
      "",
      "# Overview",
      "",
      "Setext Heading",
      "--------------",
      "",
      "## **Bold** & `Code` [Link](https://example.com)"
    ].join("\n");

    const chunks = annotateChunkHeadingIds(
      chunkMarkdown(chunkedDoc, { maxBlocksPerChunk: 1, maxCharsPerChunk: 256 })
    );
    const chunkKeys = chunks.map((chunk) => chunk.headingIdsKey).filter(Boolean);
    expect(chunkKeys.join("\0").split("\0")).toEqual([
      "overview",
      "bold--code-link",
      "overview-1",
      "setext-heading",
      "bold--code-link-1"
    ]);

    const chunkedView = render(createElement(MarkdownRenderer, { markdown: chunkedDoc }));
    const chunkedIds = Array.from(chunkedView.container.querySelectorAll("h1, h2")).map((el) => el.id);
    chunkedView.unmount();

    // Force single-pass full-doc pipeline with an unused reference definition and verify identical IDs
    const fullDocView = render(
      createElement(MarkdownRenderer, {
        markdown: `${chunkedDoc}\n\n[unused]: https://example.com`
      })
    );
    const fullDocIds = Array.from(fullDocView.container.querySelectorAll("h1, h2")).map((el) => el.id);
    fullDocView.unmount();

    expect(chunkedIds).toEqual(fullDocIds);
  });

  it("matches rehype-slug for blockquote Setext headings and nested image-in-link headings", () => {
    const doc = [
      "> Quoted Title",
      "> ============",
      "",
      "# Quoted Title",
      "",
      "# [![Img](https://example.com/a.png)](https://example.com)",
      "",
      "# [![Img](https://example.com/a.png)](https://example.com)"
    ].join("\n");

    const annotated = annotateChunkHeadingIds(
      chunkMarkdown(doc, { maxBlocksPerChunk: 1, maxCharsPerChunk: 256 })
    );
    const extractedIds = annotated
      .map((chunk) => chunk.headingIdsKey)
      .filter((key): key is string => key !== undefined);
    expect(extractedIds).toEqual(["quoted-title", "quoted-title-1", "", "-1"]);

    const chunkedView = render(createElement(MarkdownRenderer, { markdown: doc }));
    const chunkedIds = Array.from(chunkedView.container.querySelectorAll("h1")).map((el) => el.id);
    chunkedView.unmount();

    const fullDocView = render(
      createElement(MarkdownRenderer, {
        markdown: `${doc}\n\n[unused]: https://example.com`
      })
    );
    const fullDocIds = Array.from(fullDocView.container.querySelectorAll("h1")).map((el) => el.id);
    fullDocView.unmount();

    expect(chunkedIds).toEqual(["quoted-title", "quoted-title-1", "", "-1"]);
    expect(chunkedIds).toEqual(fullDocIds);
  });

  it("keeps mixed tight/loose 52-item unordered lists in 1 chunk while splitting pure tight 400-line unordered lists", () => {
    const earlyLoose = [
      "- Item 1",
      "",
      ...Array.from({ length: 51 }, (_, idx) => `- Item ${idx + 2}`)
    ].join("\n");
    const lateLoose = [
      ...Array.from({ length: 51 }, (_, idx) => `- Item ${idx + 1}`),
      "",
      "- Item 52"
    ].join("\n");

    for (const [label, doc] of [
      ["early blank line", earlyLoose],
      ["late blank line", lateLoose]
    ] as const) {
      const chunks = chunkMarkdown(doc);
      expect(chunks, label).toHaveLength(1);

      const view = render(createElement(MarkdownRenderer, { markdown: doc }));
      const list = view.container.querySelectorAll("ul");
      const items = Array.from(view.container.querySelectorAll("ul > li"));
      expect(list, label).toHaveLength(1);
      expect(items, label).toHaveLength(52);
      expect(
        items.every((li) => li.querySelector("p") !== null),
        `${label}: every li should wrap text in <p> for loose list`
      ).toBe(true);
      view.unmount();
    }

    const pureTight = Array.from({ length: 400 }, (_, idx) => `- Tight item ${idx + 1}`).join("\n");
    const tightChunks = chunkMarkdown(pureTight);
    expect(tightChunks.length).toBeGreaterThan(1);
    expect(tightChunks.every((chunk) => chunk.markdown.length <= 4096)).toBe(true);
  });
});
