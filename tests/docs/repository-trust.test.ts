import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readme = readFileSync(resolve(repoRoot, "README.md"), "utf8");

const forbiddenPhrases = [
  "Backlink-Friendly Description",
  "Suggested anchor text",
  "SEO And Attribution",
  "适合外链引用的描述",
  "推荐 anchor text",
  "SEO 与引用"
];

function markdownTargets(markdown: string) {
  return Array.from(markdown.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g), ([, rawTarget]) => {
    const withoutTitle = rawTarget.trim().replace(/^<|>$/g, "").split(/\s+["']/u, 1)[0];
    return withoutTitle.split(/[?#]/u, 1)[0];
  }).filter(Boolean);
}

describe("repository trust surface", () => {
  it("removes backlink, anchor-text, and SEO keyword-list copy", () => {
    for (const phrase of forbiddenPhrases) {
      expect(readme).not.toContain(phrase);
    }
  });

  it("keeps the README focused on a reproducible product path and honest boundaries", () => {
    expect(readme).toMatch(/^## Quick Start$/m);
    expect(readme).toContain("https://github.com/owner/repo");
    expect(readme).toMatch(/!\[[^\]]+\]\(public\/feature-screenshots\/readme-ai-workspace\.webp\)/u);
    expect(readme).toMatch(/^## Data handling$/m);
    expect(readme).toMatch(/^## Known limitations$/m);
    expect(readme).toMatch(/anonymous share pages?[^\n]*`?noindex`?/iu);
  });

  it("documents production share requirements without a silent local fallback in both languages", () => {
    const chineseHeading = readme.search(/^## 中文/mu);
    expect(chineseHeading).toBeGreaterThan(-1);

    const english = readme.slice(0, chineseHeading);
    const chinese = readme.slice(chineseHeading);

    for (const section of [english, chinese]) {
      expect(section).toContain("DATABASE_URL");
      expect(section).toContain("POSTGRES_URL");
      expect(section).toContain("IMPORT_RATE_LIMIT_SECRET");
      expect(section).toContain("BLOB_READ_WRITE_TOKEN");
      expect(section).toContain("BLOB_STORE_ID");
      expect(section).toContain("VERCEL_OIDC_TOKEN");
    }

    expect(english).toMatch(/production[^\n]*(?:does not|never)[^\n]*fall back to local/iu);
    expect(chinese).toMatch(/生产[^\n]*不(?:会|得)[^\n]*(?:回退|降级)[^\n]*本地/u);
  });

  it("distinguishes the latest tagged release from newer hosted-app updates", () => {
    expect(readme).toContain("v0.2.0");
    expect(readme).toMatch(/May 30, 2026[^\n]*PWA/iu);
    expect(readme).toMatch(/newer hosted web-app updates[^\n]*CHANGELOG\.md[^\n]*not represented by a newer GitHub tag/iu);
  });

  it("keeps every relative Markdown link and image inside the repository", () => {
    const invalidTargets: string[] = [];

    for (const target of markdownTargets(readme)) {
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/iu.test(target)) {
        continue;
      }

      let decodedTarget: string;
      try {
        decodedTarget = decodeURIComponent(target);
      } catch {
        invalidTargets.push(`${target} (invalid URL encoding)`);
        continue;
      }

      const resolvedTarget = resolve(repoRoot, decodedTarget);
      const repoRelativeTarget = relative(repoRoot, resolvedTarget);
      const staysInsideRepo = repoRelativeTarget !== ".."
        && !repoRelativeTarget.startsWith(`..\\`)
        && !repoRelativeTarget.startsWith("../")
        && !isAbsolute(repoRelativeTarget);

      if (!staysInsideRepo || !existsSync(resolvedTarget)) {
        invalidTargets.push(target);
      }
    }

    expect(invalidTargets).toEqual([]);
  });
});
