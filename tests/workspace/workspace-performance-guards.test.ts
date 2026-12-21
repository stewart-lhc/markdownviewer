import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("components/workspace/workspace-shell-view.tsx", "utf8").replace(
  /\r\n?/g,
  "\n"
);

describe("workspace performance guards", () => {
  it("keeps preview rendering on deferred markdown", () => {
    expect(source).toMatch(/const previewMarkdown = useDeferredValue\(\w+\);/);
    expect(source).toContain("useMemo(() => extractHeadings(previewMarkdown), [previewMarkdown])");
  });

  it("releases viewport height, grid columns and clipped scrolling when paginating for print", () => {
    const css = readFileSync("components/workspace/document-controls.css", "utf8");
    const printLayout = css.slice(css.lastIndexOf("@media print")).split("height: auto !important;")[0];
    expect(printLayout).toContain(".workspace-page.page-shell");
    expect(printLayout).toContain(".workspace-shell-card");
    expect(printLayout).toContain(".workspace-grid");
    expect(printLayout).toContain(".workspace-reader-body");
    expect(printLayout).toContain("display: block !important");
    expect(css.slice(css.lastIndexOf("@media print"))).toMatch(/height: auto !important;[^}]*overflow: visible !important;/);
  });

  it("skips unchanged draft storage writes", () => {
    expect(source).toContain("lastStoredDraftRef");
    expect(source).toContain("persistWorkspaceDraft");
  });

  it("keeps the new tab file picker click in the direct user action", () => {
    const start = source.indexOf("function handleNewTabFile()");
    const end = source.indexOf("async function handleNewTabFileSelected");
    const handler = source.slice(start, end);

    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(handler).not.toContain("async function handleNewTabFile");

    const fastPathStart = handler.indexOf("return;\n    }\n\n    newTabFileInputRef.current?.click();");
    const fastPath = handler.slice(fastPathStart);
    const pickerClick = fastPath.indexOf("newTabFileInputRef.current?.click()");

    expect(fastPathStart).toBeGreaterThan(-1);
    expect(fastPath.slice(0, pickerClick)).not.toContain("await");
    expect(pickerClick).toBeLessThan(fastPath.indexOf("setNewTabDialogOpen(false)", pickerClick));
  });
});
