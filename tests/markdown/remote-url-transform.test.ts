import { describe, expect, it } from "vitest";
import { resolveRemoteMarkdownUrl } from "@/lib/markdown/remote-url-transform";

const github = {
  kind: "github",
  owner: "acme",
  repo: "docs",
  ref: "main",
  path: "guides/README.md"
} as const;

describe("resolveRemoteMarkdownUrl", () => {
  it.each([
    [
      "./images/shot.png",
      "src",
      github,
      "https://raw.githubusercontent.com/acme/docs/main/guides/images/shot.png"
    ],
    [
      "../api.md#auth",
      "href",
      github,
      "https://github.com/acme/docs/blob/main/api.md#auth"
    ],
    [
      "./directory/",
      "href",
      github,
      "https://github.com/acme/docs/tree/main/guides/directory/"
    ],
    [
      "./api reference.md?plain=1#auth",
      "href",
      github,
      "https://github.com/acme/docs/blob/main/guides/api%20reference.md?plain=1#auth"
    ],
    [
      "../assets/logo.svg?v=2#preview",
      "src",
      {
        kind: "remote",
        documentUrl: "https://cdn.example.com/docs/guides/README.md?raw=1"
      },
      "https://cdn.example.com/docs/assets/logo.svg?v=2#preview"
    ]
  ] as const)("resolves %s for %s against its remote source", (url, key, context, expected) => {
    expect(resolveRemoteMarkdownUrl(url, key, context)).toBe(expected);
  });

  it.each([
    ["../../escape.png", "src", { ...github, path: "README.md" }],
    ["%2e%2e/%2E%2E/escape.png", "src", github],
    ["images%2Fprivate.png", "src", github],
    ["images%5Cprivate.png", "src", github],
    ["/\\evil.example/x", "href", github],
    [
      "/\\evil.example/x",
      "href",
      { kind: "remote", documentUrl: "https://example.com/docs/README.md" }
    ],
    [
      "\\\\host\\path",
      "href",
      { kind: "remote", documentUrl: "https://example.com/docs/README.md" }
    ],
    ["javascript:alert(1)", "href", github]
  ] as const)("rejects unsafe URL %s", (url, key, context) => {
    expect(resolveRemoteMarkdownUrl(url, key, context)).toBe("");
  });

  it.each([
    ["#installation", "href"],
    ["mailto:docs@example.com", "href"],
    ["https://example.com/docs", "href"],
    ["http://example.com/image.png", "src"],
    ["//cdn.example.com/x.png", "src"],
    ["/site-asset.svg", "src"]
  ] as const)("keeps already rooted safe URL %s unchanged", (url, key) => {
    expect(resolveRemoteMarkdownUrl(url, key, github)).toBe(url);
  });

  it("keeps a relative URL unchanged without source context", () => {
    expect(resolveRemoteMarkdownUrl("./images/shot.png", "src")).toBe("./images/shot.png");
  });
});
