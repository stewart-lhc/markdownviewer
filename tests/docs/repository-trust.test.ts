import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { describe, expect, it } from "vitest";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readme = readFileSync(resolve(repoRoot, "README.md"), "utf8");
const changelog = readFileSync(resolve(repoRoot, "CHANGELOG.md"), "utf8");

function readRequiredRepositoryFile(path: string) {
  const absolutePath = resolve(repoRoot, path);

  expect(existsSync(absolutePath), `${path} should exist`).toBe(true);

  return existsSync(absolutePath) ? readFileSync(absolutePath, "utf8") : "";
}

function expectIssueFormStructure(issueForm: string) {
  expect(issueForm).toMatch(/^name:\s*\S.+$/mu);
  expect(issueForm).toMatch(/^description:\s*\S.+$/mu);
  expect(issueForm).toMatch(/^title:\s*.+$/mu);
  expect(issueForm).toMatch(/^labels:\s*.+$/mu);
  expect(issueForm).toMatch(/^body:\s*$/mu);
}

const forbiddenPhrases = [
  "Backlink-Friendly Description",
  "Suggested anchor text",
  "SEO And Attribution",
  "适合外链引用的描述",
  "推荐 anchor text",
  "SEO 与引用"
];

function markdownTargets(markdown: string) {
  const targets: string[] = [];

  renderToStaticMarkup(
    createElement(
      ReactMarkdown,
      {
        components: {
          a({ children, href }: ComponentProps<"a">) {
            if (href) {
              targets.push(href);
            }

            return createElement("a", { href }, children);
          },
          img({ alt, src }: ComponentProps<"img">) {
            if (src) {
              targets.push(src);
            }

            return createElement("img", { alt, src });
          }
        }
      },
      markdown
    )
  );

  return targets;
}

function changelogSection(markdown: string, exactHeading: string) {
  const headings = [...markdown.matchAll(/^## .+$/gmu)];
  const headingIndex = headings.findIndex((heading) => heading[0] === exactHeading);
  const heading = headings[headingIndex];

  if (!heading || heading.index === undefined) {
    return undefined;
  }

  return markdown.slice(heading.index, headings[headingIndex + 1]?.index ?? markdown.length);
}

describe("repository trust surface", () => {
  it("extracts an exact changelog section even when a newer entry comes first", () => {
    const futureChangelog = [
      "# Changelog",
      "",
      "## 26.718 - 2026-07-18",
      "",
      "- Future entry.",
      "",
      "## 26.717 - 2026-07-17",
      "",
      "- Target trust entry.",
      "",
      "## 26.716 - 2026-07-16",
      "",
      "- Older entry."
    ].join("\n");

    const section = changelogSection(futureChangelog, "## 26.717 - 2026-07-17");

    expect(section).toContain("- Target trust entry.");
    expect(section).not.toContain("- Future entry.");
    expect(section).not.toContain("- Older entry.");
    expect(changelogSection(futureChangelog, "## 26.719 - 2026-07-19")).toBeUndefined();
  });

  it("records the repository trust cleanup in the 26.717 CalVer entry without release overclaims", () => {
    const latestEntry = changelogSection(changelog, "## 26.717 - 2026-07-17");

    expect(latestEntry).toBeDefined();
    if (!latestEntry) {
      throw new Error("Expected the 26.717 changelog section to exist");
    }

    expect(latestEntry).toMatch(/README[^\n]*(?:backlink|anchor|SEO|索链)/iu);
    expect(latestEntry).toMatch(/README[^\n]*(?:Data handling|数据处理)/iu);
    expect(latestEntry).toContain("CONTRIBUTING.md");
    expect(latestEntry).toMatch(/Issue[^\n]*PR[^\n]*templates?/iu);
    expect(latestEntry).toMatch(/v0\.2\.0[^\n]*(?:May 30, 2026|2026-05-30)[^\n]*(?:PWA|file-opening|文件打开)/iu);
    expect(latestEntry).not.toMatch(/(?:GitHub Release metadata|GitHub Release 元数据)[^\n]*(?:has been|was|已)(?:\s+been)?\s*(?:updated|更新)/iu);
    expect(latestEntry).not.toMatch(/#(?:7|8)[^\n]*(?:deployed|production|已部署|生产)/iu);
  });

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

  it("describes the repository screenshot as the actual split Feature Atlas workspace", () => {
    expect(readme).toMatch(
      /!\[(?=[^\]]*Markdown Feature Atlas)(?=[^\]]*split editor)(?=[^\]]*rendered preview)[^\]]+\]\(public\/feature-screenshots\/readme-ai-workspace\.webp\)/iu
    );
    expect(readme).not.toMatch(/!\[[^\]]*showing a README[^\]]*\]\(public\/feature-screenshots\/readme-ai-workspace\.webp\)/iu);
  });

  it("links the repository contribution guide", () => {
    expect(readme).toMatch(/\[[^\]]*contribut[^\]]*\]\(CONTRIBUTING\.md\)/iu);
  });

  it("discloses persisted waitlist context and conditional confirmation delivery in both languages", () => {
    const chineseHeading = readme.search(/^## 中文/mu);
    expect(chineseHeading).toBeGreaterThan(-1);

    const english = readme.slice(0, chineseHeading);
    const chinese = readme.slice(chineseHeading);

    for (const field of ["email", "interest", "intent", "locale", "source"]) {
      expect(english).toMatch(new RegExp(`persist[^\\n]*${field}`, "iu"));
    }
    expect(english).toMatch(/persist[^\n]*(?:user-agent|user agent|request metadata)/iu);
    expect(english).toMatch(/intent[^\n]*80/iu);
    expect(english).toMatch(/locale[^\n]*20/iu);
    expect(english).toMatch(/source[^\n]*80/iu);
    expect(english).toMatch(/(?:user-agent|user agent|request metadata)[^\n]*240/iu);
    expect(english).toMatch(/Resend[^\n]*only when[^\n]*configured/iu);

    for (const field of ["邮箱", "interest", "intent", "locale", "source"]) {
      expect(chinese).toMatch(new RegExp(`持久[^\\n]*${field}`, "u"));
    }
    expect(chinese).toMatch(/持久[^\n]*(?:User-Agent|user agent|请求元数据)/iu);
    expect(chinese).toMatch(/intent[^\n]*80/iu);
    expect(chinese).toMatch(/locale[^\n]*20/iu);
    expect(chinese).toMatch(/source[^\n]*80/iu);
    expect(chinese).toMatch(/(?:User-Agent|user agent|请求元数据)[^\n]*240/iu);
    expect(chinese).toMatch(/Resend[^\n]*仅在[^\n]*配置[^\n]*确认/u);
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

  it("describes conversion temp-file cleanup without promising crash-proof deletion", () => {
    expect(readme).not.toContain("converted in server memory");
    expect(readme).not.toContain("上传到服务端内存");
    expect(readme).toMatch(/OS temporary directory[^\n]*`finally`[^\n]*persistent storage/iu);
    expect(readme).toMatch(/process or host failure[^\n]*interrupt cleanup/iu);
    expect(readme).toMatch(/OS 临时目录[^\n]*`finally`[^\n]*持久存储/u);
    expect(readme).toMatch(/进程或宿主异常退出[^\n]*中断清理/u);
  });

  it("distinguishes the latest tagged release from newer hosted-app updates", () => {
    expect(readme).toContain("v0.2.0");
    expect(readme).toMatch(/May 30, 2026[^\n]*PWA/iu);
    expect(readme).toMatch(/newer hosted web-app updates[^\n]*CHANGELOG\.md[^\n]*not represented by a newer GitHub tag/iu);
  });

  it("collects reference-style links and images without truncating balanced parentheses", () => {
    const fixture = [
      "[guide][ref]",
      "![architecture][image-ref]",
      "",
      "[ref]: docs/guide(with-parens).md",
      "[image-ref]: public/images/diagram(with-parens).png"
    ].join("\n");

    expect(markdownTargets(fixture)).toEqual([
      "docs/guide(with-parens).md",
      "public/images/diagram(with-parens).png"
    ]);
  });

  it("keeps every relative Markdown link and image inside the repository", () => {
    const invalidTargets: string[] = [];

    for (const renderedTarget of markdownTargets(readme)) {
      const target = renderedTarget.split(/[?#]/u, 1)[0];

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

  it("documents a reproducible contribution, verification, and review workflow", () => {
    const contributing = readRequiredRepositoryFile("CONTRIBUTING.md");

    expect(contributing).toMatch(/open an issue|start with an issue|issue first/iu);
    expect(contributing).toContain("Node.js");
    expect(contributing).toContain("npm install");
    expect(contributing).toContain("npm run dev");
    expect(contributing).toContain("npm test");
    expect(contributing).toContain("npm run build -- --webpack");
    expect(contributing).toMatch(/privacy/iu);
    expect(contributing).toMatch(/security/iu);
    expect(contributing).toContain("README.md");
    expect(contributing).toContain("CHANGELOG.md");
    expect(contributing).toMatch(/release impact/iu);
    expect(contributing).toMatch(/do not commit[^\n]*(?:secret|token)/iu);
    expect(contributing).toMatch(/do not (?:commit|include)[^\n]*(?:user content|private URL|production data)/iu);
  });

  it("collects actionable bug reports without requesting private material", () => {
    const bugReport = readRequiredRepositoryFile(".github/ISSUE_TEMPLATE/bug_report.yml");

    expectIssueFormStructure(bugReport);
    for (const field of ["reproduction", "browser", "source", "privacy"]) {
      expect(bugReport).toMatch(new RegExp(`^\\s+-?\\s*id:\\s*${field}$`, "mu"));
    }

    expect(bugReport).toMatch(/do not (?:paste|include|upload|attach|share)[^\n]*(?:private content|private Markdown)/iu);
    expect(bugReport).toMatch(/do not (?:paste|include|upload|attach|share)[^\n]*full private URL/iu);
    expect(bugReport).toMatch(/do not (?:paste|include|upload|attach|share)[^\n]*(?:secret|token)/iu);
  });

  it("frames feature requests around the user problem and bounded outcome", () => {
    const featureRequest = readRequiredRepositoryFile(".github/ISSUE_TEMPLATE/feature_request.yml");

    expectIssueFormStructure(featureRequest);
    for (const field of ["problem", "workflow", "outcome", "alternatives", "scope"]) {
      expect(featureRequest).toMatch(new RegExp(`^\\s+-?\\s*id:\\s*${field}$`, "mu"));
    }
  });

  it("offers only real documentation and question routes while the security channel is gated", () => {
    const config = readRequiredRepositoryFile(".github/ISSUE_TEMPLATE/config.yml");

    expect(config).toMatch(/^blank_issues_enabled:\s*false$/mu);
    expect(config).toMatch(/^contact_links:\s*$/mu);
    expect(config).toMatch(/documentation/iu);
    expect(config).toMatch(/question/iu);
    expect(config).not.toMatch(/security/iu);
  });

  it("keeps the pull request checklist focused on delivery evidence and trust impact", () => {
    const pullRequestTemplate = readRequiredRepositoryFile(".github/PULL_REQUEST_TEMPLATE.md");

    for (const heading of ["Scope", "Tests", "Screenshots", "Docs and release impact", "Security and privacy"]) {
      expect(pullRequestTemplate).toMatch(new RegExp(`^## ${heading}$`, "mu"));
    }

    expect(pullRequestTemplate).toMatch(/- \[ \]/u);
  });
});
