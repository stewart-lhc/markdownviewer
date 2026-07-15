import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("analytics event contract", () => {
  it("documents the activation cutover, compatibility boundary, privacy rules, and rollback checks", () => {
    const contract = readFileSync(
      join(process.cwd(), "docs", "analytics-event-contract.md"),
      "utf8"
    );

    expect(contract).toContain("2026-07-16");
    expect(contract).toContain("activation_completed");
    expect(contract).toContain("first_render");
    expect(contract).toContain("import_failed");
    expect(contract).toContain("不可直接比较");
    expect(contract).toMatch(/完整 URL/);
    expect(contract).toMatch(/文件名/);
    expect(contract).toMatch(/share id/i);
    expect(contract).toMatch(/回滚/);
  });
});
