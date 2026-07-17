import { describe, expect, it } from "vitest";
import { buildMarkdownHtmlDocument } from "@/lib/workspace/export-html";

describe("buildMarkdownHtmlDocument", () => {
  it("embeds the selected markdown html template styles", () => {
    const html = buildMarkdownHtmlDocument(
      '<div class="markdown-body"><h1>Demo</h1></div>',
      "Demo <Document>",
      "terminal"
    );

    expect(html).toContain("<title>Demo &lt;Document&gt;</title>");
    expect(html).toContain('data-template="terminal"');
    expect(html).toContain("--mv-accent: #35e7a5;");
    expect(html).toContain(".markdown-export-shell");
    expect(html).toContain('<div class="markdown-body"><h1>Demo</h1></div>');
  });

  it("keeps bolder workspace templates in exported html", () => {
    const html = buildMarkdownHtmlDocument('<div class="markdown-body"><h1>Signal</h1></div>', "Signal", "signal");

    expect(html).toContain('data-template="signal"');
    expect(html).toContain("--mv-accent: #44efab;");
    expect(html).toContain('.markdown-export-shell[data-template="signal"] .markdown-body::before');
    expect(html).toContain("@keyframes mv-signal-scan");
  });

  it("preserves already rendered absolute remote URLs without a second rewrite pass", () => {
    const html = buildMarkdownHtmlDocument(
      '<div class="markdown-body"><a href="https://github.com/acme/docs/blob/main/api.md"><img alt="Shot" src="https://raw.githubusercontent.com/acme/docs/main/images/shot.png" /></a></div>',
      "Remote guide"
    );

    expect(html).toContain('href="https://github.com/acme/docs/blob/main/api.md"');
    expect(html).toContain('src="https://raw.githubusercontent.com/acme/docs/main/images/shot.png"');
    expect(html).not.toContain('src="./images/shot.png"');
  });
});
