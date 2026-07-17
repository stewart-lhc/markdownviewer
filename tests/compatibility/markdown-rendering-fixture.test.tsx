import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  markdownRenderingFixtureExpectedResults,
  markdownRenderingFixtureManifest,
  markdownRenderingFixtureMarkdown
} from "../../lib/compatibility/markdown-rendering-fixture";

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

  it("pins the portable bundle and runtime fixture source to LF in git", () => {
    const attributes = readFileSync(join(process.cwd(), ".gitattributes"), "utf8");

    expect(attributes).toMatch(
      /^public\/fixtures\/markdown-rendering\/v1\/\*\*\s+text\s+eol=lf$/m
    );
    expect(attributes).toMatch(
      /^lib\/compatibility\/markdown-rendering-fixture\.ts\s+text\s+eol=lf$/m
    );
  });
});
