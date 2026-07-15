import { afterEach, describe, expect, it, vi } from "vitest";
import { loadMarkdownSource } from "@/lib/server/load-markdown-source";
import { loadMarkdownSourceViaApi } from "@/lib/workspace/load-markdown-source";

describe("loadMarkdownSource", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("loads markdown text from normalized GitHub blob URLs", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "text/plain" }),
      ok: true,
      text: async () => "# Remote README"
    });

    const result = await loadMarkdownSource(
      "https://github.com/acme/repo/blob/main/README.md",
      fetcher
    );

    expect(fetcher).toHaveBeenCalledWith(
      "https://raw.githubusercontent.com/acme/repo/main/README.md"
    );
    expect(result.markdown).toBe("# Remote README");
    expect(result.label).toBe("GitHub source");
  });

  it("loads gist content from the GitHub gist api", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "application/json" }),
      ok: true,
      json: async () => ({
        files: {
          "demo.md": {
            filename: "demo.md",
            content: "# Gist content"
          }
        }
      })
    });

    const result = await loadMarkdownSource("https://gist.github.com/alex/123456", fetcher);

    expect(fetcher).toHaveBeenCalledWith("https://api.github.com/gists/123456");
    expect(result.markdown).toBe("# Gist content");
    expect(result.label).toBe("Gist import");
  });

  it("loads remote sources through the same-origin import api in the browser path", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        markdown: "# Imported through API",
        label: "Remote source",
        resolvedUrl: "https://example.com/readme.md"
      })
    });

    const result = await loadMarkdownSourceViaApi("https://example.com/readme.md", fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      "/api/import",
      expect.objectContaining({
        body: JSON.stringify({ source: "https://example.com/readme.md" }),
        method: "POST"
      })
    );
    expect(result.markdown).toBe("# Imported through API");
  });

  it("rejects private network urls before fetching", async () => {
    const fetcher = vi.fn();

    await expect(loadMarkdownSource("http://127.0.0.1/readme.md", fetcher)).rejects.toThrow(
      /public HTTP\(S\) Markdown URLs/
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects an HTML response before it can be treated as Markdown", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "text/html; charset=utf-8" }),
      ok: true,
      text: async () => "<!doctype html><html><body>Sign in</body></html>"
    });

    await expect(
      loadMarkdownSource("https://example.com/README.md", fetcher)
    ).rejects.toMatchObject({ code: "IMPORT_UNSUPPORTED_MEDIA_TYPE", status: 415 });
  });

  it("sniffs and rejects HTML even when it is mislabeled as plain text", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "text/plain" }),
      ok: true,
      text: async () => "\ufeff  <!doctype html><html><body>Sign in</body></html>"
    });

    await expect(
      loadMarkdownSource("https://example.com/README.md", fetcher)
    ).rejects.toMatchObject({ code: "IMPORT_HTML_REJECTED", status: 415 });
  });

  it("rejects missing content types and arbitrary octet-stream downloads", async () => {
    await expect(
      loadMarkdownSource(
        "https://example.com/README.md",
        vi.fn().mockResolvedValue({
          headers: new Headers(),
          ok: true,
          text: async () => "# Missing type"
        })
      )
    ).rejects.toMatchObject({ code: "IMPORT_UNSUPPORTED_MEDIA_TYPE" });

    await expect(
      loadMarkdownSource(
        "https://example.com/README.md",
        vi.fn().mockResolvedValue({
          headers: new Headers({ "content-type": "application/octet-stream" }),
          ok: true,
          text: async () => "# Untrusted binary response"
        })
      )
    ).rejects.toMatchObject({ code: "IMPORT_UNSUPPORTED_MEDIA_TYPE" });
  });

  it("keeps GitHub raw octet-stream and multibyte Markdown compatibility", async () => {
    const markdown = "😀".repeat(500_001);
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "application/octet-stream" }),
      ok: true,
      text: async () => markdown
    });

    const result = await loadMarkdownSource(
      "https://raw.githubusercontent.com/acme/repo/main/README.md",
      fetcher
    );

    expect(result.markdown).toBe(markdown);
  });

  it("uses one deadline across DNS, connection, and response reading", async () => {
    await expect(
      loadMarkdownSource("https://example.com/README.md", {
        timeoutMs: 5,
        secureFetch: {
          requester: vi.fn(() => new Promise(() => undefined)),
          resolver: vi.fn().mockResolvedValue([
            { address: "93.184.216.34", family: 4 }
          ])
        }
      })
    ).rejects.toMatchObject({ code: "IMPORT_TIMEOUT", status: 504 });
  });

  it("does not allow the legacy test fetcher to bypass production DNS pinning", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const fetcher = vi.fn();

    await expect(
      loadMarkdownSource("https://example.com/README.md", fetcher)
    ).rejects.toMatchObject({ code: "IMPORT_FETCH_FAILED", status: 502 });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
