import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MarkdownRenderer } from "../../components/markdown/markdown-renderer";
import {
  markdownRenderingFixtureExpectedResults,
  markdownRenderingFixtureManifest,
  markdownRenderingFixtureMarkdown
} from "../../lib/compatibility/markdown-rendering-fixture";

const mermaidMock = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn()
}));

vi.mock("mermaid", () => ({
  default: mermaidMock
}));

const fixtureRoot = join(
  process.cwd(),
  "public",
  "fixtures",
  "markdown-rendering",
  "v1"
);

const publicFixtureAssets = [
  "fixture.md",
  "expected-results.json",
  "README.md",
  "LICENSE.md",
  "relative-note.md",
  join("assets", "relative-image.svg")
] as const;

const fixtureCaseIds = [
  "commonmark-structure",
  "gfm-table-task-strike",
  "autolinks-and-references",
  "footnotes",
  "syntax-highlight",
  "mermaid-flowchart",
  "katex-math",
  "relative-resources",
  "unsafe-url-sanitization",
  "long-document-checkpoints",
  "raw-html-not-interpreted",
  "soft-breaks-become-br"
] as const;

function readPortableAsset(relativePath: string) {
  const buffer = readFileSync(join(fixtureRoot, relativePath));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);

  return { buffer, text };
}

function normalizeLineEndings(value: string) {
  return value.replace(/\r\n?/g, "\n");
}

afterEach(() => {
  cleanup();
  document.head.querySelector('link[data-markdownviewer-katex="true"]')?.remove();
  mermaidMock.initialize.mockReset();
  mermaidMock.render.mockReset();
});

describe("versioned Markdown rendering fixture", () => {
  it("publishes a stable v1 manifest with canonical paths and case ids", () => {
    expect(markdownRenderingFixtureManifest).toEqual({
      schemaVersion: 1,
      fixtureVersion: "1.0.0",
      license: "MIT",
      updatedAt: "2026-07-17",
      rawPath: "/fixtures/markdown-rendering/v1/fixture.md",
      openPath: "/workspace?sample=compatibility-v1",
      expectedResultsPath:
        "/fixtures/markdown-rendering/v1/expected-results.json",
      assetBasePath: "/fixtures/markdown-rendering/v1/",
      cases: fixtureCaseIds
    });
  });

  it("ships every portable text asset as UTF-8 without a BOM or CRLF", () => {
    for (const relativePath of publicFixtureAssets) {
      const { buffer, text } = readPortableAsset(relativePath);

      expect(buffer.subarray(0, 3)).not.toEqual(
        Buffer.from([0xef, 0xbb, 0xbf])
      );
      expect(text, `${relativePath} must use LF-only line endings`).not.toContain(
        "\r"
      );
      expect(text.length, `${relativePath} must not be empty`).toBeGreaterThan(0);
    }
  });

  it("keeps the portable Markdown byte content aligned with the runtime sample", () => {
    const { text: portableMarkdown } = readPortableAsset("fixture.md");

    expect(normalizeLineEndings(portableMarkdown)).toBe(
      normalizeLineEndings(markdownRenderingFixtureMarkdown)
    );
  });

  it("keeps public expected results deeply aligned with the TypeScript contract", () => {
    const { text } = readPortableAsset("expected-results.json");

    expect(JSON.parse(text)).toEqual(markdownRenderingFixtureExpectedResults);
  });

  it("keeps expected result case ids unique and ordered exactly like the manifest", () => {
    const expectedResultCaseIds = markdownRenderingFixtureExpectedResults.cases.map(
      ({ id }) => id
    );
    const manifestCaseIds = [...markdownRenderingFixtureManifest.cases];

    expect(expectedResultCaseIds).toEqual(manifestCaseIds);
    expect(new Set(expectedResultCaseIds).size).toBe(expectedResultCaseIds.length);
    expect(new Set(manifestCaseIds).size).toBe(manifestCaseIds.length);
  });

  it("documents fixture input changes as major and limits patches to README or metadata", () => {
    const { text } = readPortableAsset("README.md");

    expect(text).toContain(
      "- Major: remove a case or change an existing `fixture.md` case input or expected semantic result."
    );
    expect(text).toContain(
      "- Patch: correct README wording or metadata without changing any `fixture.md` case input or expected semantic result."
    );
  });

  it("pins the portable bundle and runtime fixture source to LF in git", () => {
    const attributes = readFileSync(join(process.cwd(), ".gitattributes"), "utf8");

    expect(attributes).toMatch(
      /^public\/fixtures\/markdown-rendering\/v1\/\*\*\s+text\s+eol=lf$/m
    );
    expect(attributes).toMatch(
      /^lib\/compatibility\/markdown-rendering-fixture\.ts\s+text\s+eol=lf$/m
    );
  });

  it("characterizes the complete fixture through the production renderer", async () => {
    const user = userEvent.setup();
    mermaidMock.render.mockImplementation((_id, _chart, callback) => {
      callback(
        '<svg data-testid="fixture-mermaid-svg" viewBox="0 0 160 60"><text>Fixture flow</text></svg>'
      );
      return undefined;
    });

    const { container } = render(
      <MarkdownRenderer
        markdown={markdownRenderingFixtureMarkdown}
        sourceContext={{
          kind: "remote",
          documentUrl: `https://markdownviewer.run${markdownRenderingFixtureManifest.rawPath}`
        }}
      />
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Markdown Rendering Fixture v1" })
    ).toBeInTheDocument();
    const structureParagraph = screen.getByText("strong emphasis").closest("p");
    expect(structureParagraph).toHaveTextContent(
      "This paragraph contains strong emphasis, emphasis, and an escaped *literal asterisk*."
    );
    expect(structureParagraph?.querySelectorAll("strong")).toHaveLength(1);
    expect(structureParagraph?.querySelector("strong")).toHaveTextContent("strong emphasis");
    expect(structureParagraph?.querySelectorAll("em")).toHaveLength(1);
    expect(structureParagraph?.querySelector("em")).toHaveTextContent("emphasis");
    expect(container.querySelectorAll("hr")).toHaveLength(1);
    const quote = container.querySelector("blockquote");
    expect(quote).toHaveTextContent("A blockquote keeps its semantic structure.");
    expect(within(quote as HTMLElement).getByRole("list")).toHaveTextContent(
      "A list can be nested inside the quote."
    );
    const orderedList = screen.getByText("First ordered item").closest("ol");
    expect(orderedList).toBeInTheDocument();
    expect(within(orderedList as HTMLElement).getByText("Nested unordered item")).toBeInTheDocument();

    const table = screen.getByRole("table");
    expect(within(table).getByText("Task list")).toBeInTheDocument();
    expect(within(table).getByText("Interactive-looking, not editable")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Completed task" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Incomplete task" })).not.toBeChecked();
    expect(screen.getByText("crossed out").closest("del")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Explicit link" })).toHaveAttribute(
      "href",
      "https://example.com/explicit"
    );
    expect(screen.getByRole("link", { name: "https://example.com/autolink" })).toHaveAttribute(
      "href",
      "https://example.com/autolink"
    );
    expect(screen.getByRole("link", { name: "fragment link" })).toHaveAttribute(
      "href",
      "#checkpoint-12"
    );
    expect(screen.getByRole("link", { name: "reference link" })).toHaveAttribute(
      "href",
      "https://example.com/reference"
    );

    expect(container.querySelector("sup a[data-footnote-ref]")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to footnote reference" })).toHaveAttribute(
      "data-footnote-backref"
    );

    expect(container.querySelector(".code-frame code.language-typescript.hljs")).toBeInTheDocument();
    expect(container.querySelector(".code-frame .hljs-keyword")).toBeInTheDocument();
    expect(container.querySelector(".katex")).toBeInTheDocument();
    expect(container.querySelector(".katex-display")).toBeInTheDocument();

    expect(screen.getByRole("img", { name: "Relative fixture image" })).toHaveAttribute(
      "src",
      "https://markdownviewer.run/fixtures/markdown-rendering/v1/assets/relative-image.svg"
    );
    expect(screen.getByRole("link", { name: "Open the relative fixture note" })).toHaveAttribute(
      "href",
      "https://markdownviewer.run/fixtures/markdown-rendering/v1/relative-note.md"
    );
    expect(screen.getByText("This javascript URL must not be navigable").closest("a")).not.toHaveAttribute(
      "href"
    );

    for (let checkpoint = 1; checkpoint <= 12; checkpoint += 1) {
      const label = String(checkpoint).padStart(2, "0");
      expect(
        screen.getByRole("heading", { level: 3, name: `Checkpoint ${label}` })
      ).toBeVisible();
    }
    expect(screen.getByText("Final checkpoint reached.")).toBeVisible();
    expect(container.querySelector("details")).not.toBeInTheDocument();
    expect(container).toHaveTextContent(
      "<details><summary>Raw HTML probe</summary>This must not become an active details widget.</details>"
    );

    const softBreakParagraph = screen.getByText(/Soft line one/).closest("p");
    expect(softBreakParagraph).toHaveTextContent("Soft line one Soft line two.");
    expect(softBreakParagraph?.querySelector("br")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^render$/i }));

    await waitFor(() => {
      expect(screen.getByTestId("fixture-mermaid-svg")).toBeInTheDocument();
    });
    expect(mermaidMock.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-/),
      expect.stringContaining("Input[Portable fixture] --> Render[Markdown renderer]"),
      expect.any(Function),
      expect.any(HTMLElement)
    );
  });
});
