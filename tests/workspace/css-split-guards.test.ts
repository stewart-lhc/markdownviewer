import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("CSS split and bundle budget guards", () => {
  it("keeps app/globals.css under 95 KB after splitting workspace styles", () => {
    const globalsBytes = statSync("app/globals.css").size;

    expect(globalsBytes).toBeLessThan(97280);
    expect(existsSync("app/workspace.css")).toBe(true);
    expect(statSync("app/workspace.css").size).toBeGreaterThan(20000);
  });

  it("imports workspace.css in every workspace and share route layout", () => {
    const layouts = [
      "app/workspace/layout.tsx",
      "app/zh-CN/workspace/layout.tsx",
      "app/share/[id]/layout.tsx",
      "app/zh-CN/share/[id]/layout.tsx"
    ];

    for (const layoutPath of layouts) {
      const source = readFileSync(layoutPath, "utf8");
      expect(source, `${layoutPath} must import workspace.css`).toMatch(/workspace\.css/);
    }

    const rootLayout = readFileSync("app/layout.tsx", "utf8");
    expect(rootLayout).not.toMatch(/workspace\.css/);
  });
});
