import { describe, expect, it } from "vitest";
import {
  createRemoteDocumentContext,
  normalizeRemoteDocumentContext
} from "@/lib/markdown/remote-document-context";

describe("remote document context", () => {
  it.each([
    {
      input: "https://github.com/acme/docs",
      options: { githubPath: "README.md" },
      resolvedUrl:
        "https://raw.githubusercontent.com/acme/docs/release/v2/README.md",
      result: {
        kind: "github",
        owner: "acme",
        repo: "docs",
        ref: "release/v2",
        path: "README.md"
      }
    },
    {
      input: "https://github.com/acme/docs/blob/main/guides/README.md",
      resolvedUrl:
        "https://raw.githubusercontent.com/acme/docs/main/guides/README.md",
      result: {
        kind: "github",
        owner: "acme",
        repo: "docs",
        ref: "main",
        path: "guides/README.md"
      }
    },
    {
      input:
        "https://raw.githubusercontent.com/acme/docs/main/guides/README.md",
      resolvedUrl:
        "https://raw.githubusercontent.com/acme/docs/main/guides/README.md",
      result: {
        kind: "github",
        owner: "acme",
        repo: "docs",
        ref: "main",
        path: "guides/README.md"
      }
    },
    {
      input: "https://example.com/latest",
      resolvedUrl: "https://cdn.example.com/docs/README.md",
      result: {
        kind: "remote",
        documentUrl: "https://cdn.example.com/docs/README.md"
      }
    }
  ])("creates a canonical context for $input", ({ input, options, resolvedUrl, result }) => {
    expect(createRemoteDocumentContext(input, resolvedUrl, options)).toEqual(result);
  });

  it.each([
    undefined,
    null,
    [],
    { kind: "remote", documentUrl: "javascript:alert(1)" },
    { kind: "remote", documentUrl: "https://user:secret@example.com/readme.md" },
    { kind: "remote", documentUrl: "http://localhost/readme.md" },
    { kind: "remote", documentUrl: "http://127.0.0.1/readme.md" },
    { kind: "remote", documentUrl: "http://10.0.0.4/readme.md" },
    { kind: "remote", documentUrl: "http://192.0.2.1/readme.md" },
    { kind: "remote", documentUrl: "http://[::1]/readme.md" },
    { kind: "remote", documentUrl: `https://example.com/${"x".repeat(4_097)}` },
    { kind: "remote", documentUrl: "https://example.com/readme.md", extra: true },
    { kind: "github", owner: "acme", repo: "docs", ref: "", path: "README.md" },
    { kind: "github", owner: "acme", repo: "docs", ref: "main", path: "/README.md" },
    { kind: "github", owner: "acme", repo: "docs", ref: "main", path: "../README.md" },
    { kind: "github", owner: "acme", repo: "docs", ref: "main", path: "docs/../../README.md" },
    { kind: "github", owner: "acme-", repo: "docs", ref: "main", path: "README.md" },
    { kind: "github", owner: "acme--docs", repo: "docs", ref: "main", path: "README.md" },
    { kind: "github", owner: "acme", repo: ".", ref: "main", path: "README.md" },
    { kind: "github", owner: "acme", repo: "..", ref: "main", path: "README.md" },
    { kind: "github", owner: "a".repeat(40), repo: "docs", ref: "main", path: "README.md" },
    { kind: "github", owner: "acme", repo: "r".repeat(101), ref: "main", path: "README.md" },
    { kind: "github", owner: "acme", repo: "docs", ref: "r".repeat(4_097), path: "README.md" },
    { kind: "github", owner: "acme", repo: "docs", ref: "main", path: "p".repeat(4_097) }
  ])("rejects an unsafe or malformed context: %#", (value) => {
    expect(normalizeRemoteDocumentContext(value)).toBeUndefined();
  });

  it("normalizes a valid context without trusting the input object", () => {
    const value = {
      kind: "github",
      owner: "acme",
      repo: "docs",
      ref: "release/v2",
      path: "guides/README.md"
    };

    expect(normalizeRemoteDocumentContext(value)).toEqual(value);
    expect(normalizeRemoteDocumentContext(value)).not.toBe(value);
  });

  it.each([
    [
      "https://github.com/acme/docs",
      "https://raw.githubusercontent.com/acme/docs/release/v2/README.txt",
      { githubPath: "README.md" }
    ],
    [
      "https://github.com/acme/docs",
      "https://raw.githubusercontent.com/acme/docs/release/v2/README.md",
      { githubPath: "../README.md" }
    ],
    [
      "https://github.com/acme/docs/blob/main/guides/README.md",
      "https://raw.githubusercontent.com/acme/docs/dev/guides/README.md",
      undefined
    ],
    [
      "https://raw.githubusercontent.com/acme/docs//README.md",
      "https://raw.githubusercontent.com/acme/docs//README.md",
      undefined
    ],
    [
      "https://example.com/readme.md",
      "https://user:secret@example.com/readme.md",
      undefined
    ]
  ])("does not create an unproven context for %s", (input, resolvedUrl, options) => {
    expect(createRemoteDocumentContext(input, resolvedUrl, options)).toBeUndefined();
  });
});
