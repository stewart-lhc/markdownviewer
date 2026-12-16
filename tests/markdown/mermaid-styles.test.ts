import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = [
  readFileSync("D:/GitHub/markdownviewer/app/globals.css", "utf8"),
  readFileSync("D:/GitHub/markdownviewer/app/workspace.css", "utf8")
].join("\n");

describe("mermaid diagram styles", () => {
  it("renders Mermaid SVGs inside a zoomable viewer instead of clipping them to card width", () => {
    const svgRuleMatch = css.match(/\.mermaid-svg svg \{([\s\S]*?)\}/);

    expect(svgRuleMatch).not.toBeNull();
    expect(css).toContain(".mermaid-viewer-controls {");
    expect(css).toContain(".mermaid-svg-inner {");
    expect(css).toContain(".mermaid-lightbox {");
    expect(svgRuleMatch?.[1]).toContain("overflow: visible;");
    expect(svgRuleMatch?.[1]).toContain("max-width: none;");
    expect(svgRuleMatch?.[1]).toContain("height: 100%;");
    expect(svgRuleMatch?.[1]).not.toContain("min-width: 100%;");
  });

  it("keeps wheel zoom inside the Mermaid viewer instead of scrolling the reader", () => {
    const surfaceRuleMatch = css.match(/(?:^|\r?\n)\.mermaid-svg \{([\s\S]*?)\r?\n\}/);

    expect(surfaceRuleMatch).not.toBeNull();
    expect(surfaceRuleMatch?.[1]).toContain("overscroll-behavior: contain;");
    expect(surfaceRuleMatch?.[1]).toContain("touch-action: none;");
  });

  it("gives Mermaid diagrams a dedicated dark viewer surface", () => {
    expect(css).toContain('html[data-theme="terminal"]');
    expect(css).toContain("--mermaid-viewer-bg: #101217;");
    expect(css).toContain("--mermaid-viewer-panel: rgba(19, 22, 29, 0.86);");
  });

  it("keeps rendered diagrams out of scroll virtualization to avoid repaint flashing", () => {
    const frameRuleMatch = css.match(/\.workspace-reader-body \.markdown-body > \.mermaid-frame \{([\s\S]*?)\}/);

    expect(frameRuleMatch).not.toBeNull();
    expect(frameRuleMatch?.[1]).toContain("content-visibility: visible;");
    expect(frameRuleMatch?.[1]).toContain("contain-intrinsic-size: none;");
  });
});
