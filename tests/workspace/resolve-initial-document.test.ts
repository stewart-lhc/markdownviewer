import { describe, expect, it, vi } from "vitest";
import { resolveInitialWorkspaceDocument } from "@/lib/workspace/resolve-initial-document";
import { importError } from "@/lib/server/import-errors";
import { createSharedDocument } from "@/lib/share/share-store";
import {
  markdownRenderingFixtureManifest,
  markdownRenderingFixtureMarkdown
} from "@/lib/compatibility/markdown-rendering-fixture";

describe("resolveInitialWorkspaceDocument", () => {
  it("falls back to the starter sample when no source is provided", async () => {
    const result = await resolveInitialWorkspaceDocument({});

    expect(result.analyticsContext).toEqual({
      sourceKind: "starter"
    });
    expect(result.sourceInput).toBe("");
    expect(result.markdown).toMatch(/Markdown Feature Atlas/);
    expect(result.markdown).toMatch(/- \[x\] Paste markdown snippets/);
    expect(result.markdown).toMatch(/\| Syntax \| Example \| Status \|/);
    expect(result.markdown).toMatch(/```ts/);
    expect(result.markdown).toMatch(/```json/);
    expect(result.markdown).toMatch(/```python/);
    expect(result.markdown).toMatch(/```yaml/);
    expect(result.markdown).toMatch(/```mermaid/);
    expect(result.markdown).toMatch(/\$\$[\s\S]*\\int_0\^1 x\^2 dx[\s\S]*\$\$/);
    expect(result.markdown).toMatch(/!\[Workspace preview placeholder\]/);
    expect(result.markdown).toMatch(/\/sample-markdown-preview\.svg/);
    expect(result.markdown).not.toMatch(/hello@example\.com/);
    expect(result.markdown).not.toMatch(/placehold\.co/);
    expect(result.markdown).toMatch(/<https:\/\/markdown\.live>/);
    expect(result.markdown).toMatch(/```html/);
    expect(result.markdown).toMatch(/\[\^1\]:/);
  });

  it("opens the focused math sample from the strongest search landing page", async () => {
    const result = await resolveInitialWorkspaceDocument({
      entry: "markdown-math-preview",
      sample: "math"
    });

    expect(result.analyticsContext).toEqual({
      entryPoint: "markdown-math-preview",
      sourceKind: "sample"
    });
    expect(result.sourceInput).toBe("");
    expect(result.markdown).toMatch(/Markdown Math Preview/);
    expect(result.markdown).toMatch(/\\int_0\^1 x\^2/);
    expect(result.markdown).not.toMatch(/Markdown Feature Atlas/);
  });

  it("opens the versioned compatibility fixture locally with its canonical resource context", async () => {
    const fetcher = vi.fn();
    const beforeRemoteImport = vi.fn();

    const result = await resolveInitialWorkspaceDocument(
      { sample: "compatibility-v1" },
      fetcher,
      "en",
      beforeRemoteImport
    );

    expect(result).toEqual({
      analyticsContext: { sourceKind: "sample" },
      markdown: markdownRenderingFixtureMarkdown,
      sourceContext: {
        kind: "remote",
        documentUrl: `https://markdownviewer.run${markdownRenderingFixtureManifest.rawPath}`
      },
      sourceInput: ""
    });
    expect(fetcher).not.toHaveBeenCalled();
    expect(beforeRemoteImport).not.toHaveBeenCalled();
  });

  it.each([
    ["starter", /Markdown Feature Atlas/],
    ["mermaid", /Mermaid Markdown Preview/]
  ])("keeps the legacy %s sample classified as a local sample", async (sample, expectedHeading) => {
    const result = await resolveInitialWorkspaceDocument({ sample });

    expect(result.analyticsContext).toEqual({ sourceKind: "sample" });
    expect(result.markdown).toMatch(expectedHeading);
    expect(result.sourceInput).toBe("");
    expect(result).not.toHaveProperty("sourceContext");
  });

  it("keeps an unknown sample value on the legacy Starter fallback without marking it as Sample", async () => {
    const result = await resolveInitialWorkspaceDocument({ sample: "unknown" });

    expect(result.markdown).toMatch(/Markdown Feature Atlas/);
    expect(result.analyticsContext).toEqual({
      sourceKind: "starter"
    });
  });

  it("opens a blank import-ready workspace for task-specific landing pages", async () => {
    const result = await resolveInitialWorkspaceDocument({ intent: "ai" });

    expect(result).toEqual({
      analyticsContext: {
        sourceKind: "intent"
      },
      markdown: "",
      sourceInput: ""
    });
  });

  it("loads a remote source before rendering the workspace", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "text/plain" }),
      ok: true,
      text: async () => "# Loaded on the server"
    });

    const result = await resolveInitialWorkspaceDocument(
      {
        entry: "readme-viewer",
        source: "https://github.com/acme/repo/blob/main/README.md"
      },
      fetcher
    );

    expect(result.analyticsContext).toEqual({
      entryPoint: "readme-viewer",
      importOutcome: "success",
      sourceKind: "github"
    });
    expect(result.sourceInput).toBe("https://github.com/acme/repo/blob/main/README.md");
    expect(result.markdown).toBe("# Loaded on the server");
    expect(result.sourceContext).toEqual({
      kind: "github",
      owner: "acme",
      repo: "repo",
      ref: "main",
      path: "README.md"
    });
  });

  it.each([
    ["https://gist.github.com/alex/123456", "gist"],
    ["https://example.com/readme.md", "remote-url"]
  ] as const)("classifies an initial %s import without retaining the URL", async (source, sourceKind) => {
    const fetcher = vi.fn().mockImplementation(async (requestedUrl: string) => {
      if (requestedUrl.startsWith("https://api.github.com/gists/")) {
        return {
          headers: new Headers({ "content-type": "application/json" }),
          ok: true,
          json: async () => ({
            files: {
              "README.md": {
                content: "# Loaded initial source",
                filename: "README.md"
              }
            }
          })
        };
      }

      return {
        headers: new Headers({ "content-type": "text/plain" }),
        ok: true,
        text: async () => "# Loaded initial source"
      };
    });

    const result = await resolveInitialWorkspaceDocument({ source }, fetcher);

    expect(result.analyticsContext).toEqual({
      importOutcome: "success",
      sourceKind
    });
    expect(JSON.stringify(result.analyticsContext)).not.toContain(source);
  });

  it("resolves custom protocol handler sources before loading remote markdown", async () => {
    const beforeRemoteImport = vi.fn().mockResolvedValue(undefined);
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "text/plain" }),
      ok: true,
      text: async () => "# Loaded from protocol"
    });

    const result = await resolveInitialWorkspaceDocument(
      {
        source: "web+markdownviewer:https%3A%2F%2Fexample.com%2FREADME.md"
      },
      fetcher,
      "en",
      beforeRemoteImport
    );

    expect(fetcher).toHaveBeenCalledWith("https://example.com/README.md");
    expect(result.sourceInput).toBe("https://example.com/README.md");
    expect(result.markdown).toBe("# Loaded from protocol");
    expect(beforeRemoteImport).toHaveBeenCalledTimes(1);
  });

  it("surfaces preload failures without replacing the requested document with the starter sample", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: false
    });

    const result = await resolveInitialWorkspaceDocument(
      {
        source: "https://example.com/missing.md"
      },
      fetcher
    );

    expect(result.sourceInput).toBe("https://example.com/missing.md");
    expect(result.markdown).toBe("");
    expect(result.statusMessage).toMatch(/failed to fetch/i);
    expect(result.analyticsContext).toEqual({
      importFailureReason: "fetch_failed",
      importOutcome: "failure",
      sourceKind: "remote-url"
    });
  });

  it("consumes the shared remote-import guard exactly once before an SSR fetch", async () => {
    const beforeRemoteImport = vi.fn().mockResolvedValue(undefined);
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "text/plain" }),
      ok: true,
      text: async () => "# Guarded import"
    });

    const result = await resolveInitialWorkspaceDocument(
      { source: "https://example.com/README.md" },
      fetcher,
      "en",
      beforeRemoteImport
    );

    expect(result.markdown).toBe("# Guarded import");
    expect(beforeRemoteImport).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("stops an SSR source import when the persistent guard fails closed", async () => {
    const fetcher = vi.fn();
    const beforeRemoteImport = vi.fn().mockRejectedValue(
      importError(
        "IMPORT_RATE_LIMIT_UNAVAILABLE",
        "Remote import is temporarily unavailable.",
        503
      )
    );

    const result = await resolveInitialWorkspaceDocument(
      { source: "https://example.com/README.md" },
      fetcher,
      "en",
      beforeRemoteImport
    );

    expect(result.markdown).toBe("");
    expect(result.statusMessage).toBe("Remote import is temporarily unavailable.");
    expect(beforeRemoteImport).toHaveBeenCalledTimes(1);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not charge the remote limiter for Markdown text in a source query", async () => {
    const beforeRemoteImport = vi.fn();
    const result = await resolveInitialWorkspaceDocument(
      { source: "# Local query Markdown" },
      undefined,
      "en",
      beforeRemoteImport
    );

    expect(result.markdown).toBe("# Local query Markdown");
    expect(beforeRemoteImport).not.toHaveBeenCalled();
  });

  it("loads a shared document when the workspace is opened from a public share page", async () => {
    const result = await resolveInitialWorkspaceDocument({
      share: "starter-doc"
    });

    expect(result.sourceInput).toBe("share:starter-doc:open");
    expect(result.markdown).toMatch(/Markdown Feature Atlas/);
    expect(result.statusMessage).toBe("Opened shared Markdown in the workspace.");
    expect(result.analyticsContext).toEqual({
      sourceKind: "share"
    });
    expect(result).not.toHaveProperty("sourceContext");
  });

  it("preserves a shared remote document context when opening it in the workspace", async () => {
    const sourceContext = {
      kind: "github",
      owner: "acme",
      repo: "docs",
      ref: "main",
      path: "guides/README.md"
    } as const;
    const shared = await createSharedDocument("# Shared remote guide", undefined, sourceContext);

    const result = await resolveInitialWorkspaceDocument({
      share: shared.id
    });

    expect(result.sourceInput).toBe(`share:${shared.id}:open`);
    expect(result.sourceContext).toEqual(sourceContext);
  });

  it("marks shared documents opened as editable copies", async () => {
    const result = await resolveInitialWorkspaceDocument({
      share: "starter-doc",
      shareAction: "copy"
    });

    expect(result.sourceInput).toBe("share:starter-doc:copy");
    expect(result.markdown).toMatch(/Markdown Feature Atlas/);
    expect(result.statusMessage).toBe("Opened an editable copy of this shared Markdown.");
  });

  it("marks shared documents opened as templates", async () => {
    const result = await resolveInitialWorkspaceDocument({
      share: "starter-doc",
      shareAction: "template"
    });

    expect(result.sourceInput).toBe("share:starter-doc:template");
    expect(result.markdown).toMatch(/Markdown Feature Atlas/);
    expect(result.statusMessage).toBe("Opened this shared Markdown as a template.");
  });

  it("falls back to open for unknown share actions", async () => {
    const result = await resolveInitialWorkspaceDocument({
      share: "starter-doc",
      shareAction: "overwrite"
    });

    expect(result.sourceInput).toBe("share:starter-doc:open");
    expect(result.markdown).toMatch(/Markdown Feature Atlas/);
  });

  it("does not mark a missing shared document as a source", async () => {
    const result = await resolveInitialWorkspaceDocument({
      share: "definitely-missing-share"
    });

    expect(result.sourceInput).toBe("");
    expect(result.markdown).toBe("");
    expect(result.statusMessage).toBe("Shared document not found.");
  });
});
