import { describe, expect, it } from "vitest";
import { GitHubReadmeCache } from "@/lib/server/github-readme-cache";

describe("GitHub README cache", () => {
  it("expires positive and negative entries with separate short TTLs", () => {
    let now = 1_000;
    const cache = new GitHubReadmeCache({
      negativeTtlMs: 10,
      now: () => now,
      positiveTtlMs: 20
    });

    cache.setSuccess(
      "acme/readme",
      "# README",
      "https://raw.githubusercontent.com/acme/readme/dev/README.md",
      {
        kind: "github",
        owner: "acme",
        repo: "readme",
        ref: "dev",
        path: "README.md"
      }
    );
    cache.setFailure("acme/missing", {
      code: "IMPORT_GITHUB_README_MISSING",
      message: "missing",
      status: 404
    });

    now += 11;
    expect(cache.get("acme/missing")).toBeUndefined();
    expect(cache.get("acme/readme")).toMatchObject({
      kind: "success",
      resolvedUrl: "https://raw.githubusercontent.com/acme/readme/dev/README.md",
      sourceContext: {
        kind: "github",
        owner: "acme",
        repo: "readme",
        ref: "dev",
        path: "README.md"
      }
    });
    now += 10;
    expect(cache.get("acme/readme")).toBeUndefined();
  });

  it("enforces both entry count and total byte bounds with LRU eviction", () => {
    const cache = new GitHubReadmeCache({ maxEntries: 2, maxTotalBytes: 10 });

    cache.setSuccess("first", "12345");
    cache.setSuccess("second", "67890");
    expect(cache.get("first")).toBeDefined();
    cache.setSuccess("third", "abcde");

    expect(cache.get("second")).toBeUndefined();
    expect(cache.get("first")).toBeDefined();
    expect(cache.get("third")).toBeDefined();
    expect(cache.byteSize).toBeLessThanOrEqual(10);
    expect(cache.size).toBe(2);

    cache.setSuccess("oversized", "x".repeat(11));
    expect(cache.get("oversized")).toBeUndefined();
    expect(cache.byteSize).toBeLessThanOrEqual(10);
  });
});
