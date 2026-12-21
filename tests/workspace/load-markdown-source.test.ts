import { afterEach, describe, expect, it, vi } from "vitest";
import { GitHubReadmeCache } from "@/lib/server/github-readme-cache";
import { loadMarkdownSource } from "@/lib/server/load-markdown-source";
import type { SecureRemoteFetchOptions } from "@/lib/server/secure-remote-fetch";
import { loadMarkdownSourceViaApi } from "@/lib/workspace/load-markdown-source";

describe("loadMarkdownSource", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(["README.markdown", "README", "README.txt"])(
    "loads a GitHub repository root through one README API call for %s",
    async (filename) => {
      const markdown = `# Loaded ${filename}`;
      const downloadUrl = `https://raw.githubusercontent.com/acme/repo/release/v2/${filename}`;
      const fetcher = vi.fn().mockResolvedValue({
        headers: new Headers({ "content-type": "application/json" }),
        ok: true,
        json: async () => ({
          content: Buffer.from(markdown).toString("base64"),
          download_url: downloadUrl,
          encoding: "base64",
          name: filename,
          path: filename
        })
      });

      const result = await loadMarkdownSource("https://github.com/acme/repo/?tab=readme#top", {
        fetchResponse: async (url) => {
          const response = await fetcher(url);
          const text = JSON.stringify(await response.json());
          return {
            resolvedUrl: url,
            response: {
              abort: vi.fn(),
              body: (async function* body() { yield Buffer.from(text); })(),
              headers: response.headers,
              status: 200
            }
          };
        },
        githubCache: new GitHubReadmeCache()
      });

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(fetcher).toHaveBeenCalledWith("https://api.github.com/repos/acme/repo/readme");
      expect(result).toMatchObject({
        label: "GitHub repository README",
        markdown,
        resolvedUrl: downloadUrl,
        sourceContext: {
          kind: "github",
          owner: "acme",
          repo: "repo",
          ref: "release/v2",
          path: filename
        }
      });
    }
  );

  it("rejects a GitHub-recognized RST README instead of rendering it as Markdown", async () => {
    const rst = "Project\n=======\n\n.. note:: This is reStructuredText.";
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "application/json" }),
      ok: true,
      json: async () => ({
        content: Buffer.from(rst).toString("base64"),
        download_url: "https://raw.githubusercontent.com/acme/rst/main/README.rst",
        encoding: "base64",
        name: "README.rst",
        path: "README.rst"
      })
    });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      await expect(
        loadMarkdownSource("https://github.com/acme/rst", fetcher)
      ).rejects.toMatchObject({
        code: "IMPORT_GITHUB_README_UNSUPPORTED",
        status: 415
      });
    }

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("uses the validated GitHub raw URL when API content must be downloaded", async () => {
    const downloadUrl = "https://raw.githubusercontent.com/acme/repo/trunk/README.md";
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        headers: new Headers({ "content-type": "application/json" }),
        ok: true,
        json: async () => ({
          content: null,
          download_url: downloadUrl,
          encoding: "none",
          name: "README.md",
          path: "README.md"
        })
      })
      .mockResolvedValueOnce({
        headers: new Headers({ "content-type": "text/plain" }),
        ok: true,
        text: async () => "# Fallback README"
      });

    const result = await loadMarkdownSource(
      "https://github.com/acme/repo",
      fetcher
    );

    expect(fetcher).toHaveBeenNthCalledWith(1, "https://api.github.com/repos/acme/repo/readme");
    expect(fetcher).toHaveBeenNthCalledWith(2, downloadUrl);
    expect(result).toMatchObject({ markdown: "# Fallback README", resolvedUrl: downloadUrl });
  });

  it("rejects invalid UTF-8 bytes from a GitHub raw fallback", async () => {
    const downloadUrl = "https://raw.githubusercontent.com/acme/invalid-utf8/main/README.md";
    const fetchResponse = vi.fn(async (url: string) => {
      const api = url.includes("api.github.com");
      const body = api
        ? Buffer.from(JSON.stringify({
            content: null,
            download_url: downloadUrl,
            encoding: "none",
            name: "README.md",
            path: "README.md"
          }))
        : Buffer.from([0xc3, 0x28]);

      return {
        resolvedUrl: url,
        response: {
          abort: vi.fn(),
          body: (async function* chunks() { yield body; })(),
          headers: new Headers({
            "content-type": api ? "application/json" : "text/plain"
          }),
          status: 200
        }
      };
    });

    await expect(
      loadMarkdownSource("https://github.com/acme/invalid-utf8", {
        fetchResponse,
        githubCache: new GitHubReadmeCache()
      })
    ).rejects.toMatchObject({ code: "IMPORT_GITHUB_RESPONSE_INVALID", status: 502 });
    expect(fetchResponse).toHaveBeenCalledTimes(2);
  });

  it("rejects untrusted or cross-repository GitHub download URLs", async () => {
    for (const downloadUrl of [
      "https://example.com/acme/repo/main/README.md",
      "https://raw.githubusercontent.com/other/repo/main/README.md",
      "https://raw.githubusercontent.com/acme/other/main/README.md"
    ]) {
      const fetcher = vi.fn().mockResolvedValue({
        headers: new Headers({ "content-type": "application/json" }),
        ok: true,
        json: async () => ({
          content: null,
          download_url: downloadUrl,
          encoding: "none",
          name: "README.md",
          path: "README.md"
        })
      });

      await expect(
        loadMarkdownSource("https://github.com/acme/repo", {
          fetchResponse: async (url, options) => {
            const response = await fetcher(url, options);
            return {
              resolvedUrl: url,
              response: {
                abort: vi.fn(),
                body: (async function* body() { yield Buffer.from(JSON.stringify(await response.json())); })(),
                headers: response.headers,
                status: 200
              }
            };
          },
          githubCache: new GitHubReadmeCache()
        })
      ).rejects.toMatchObject({ code: "IMPORT_GITHUB_RESPONSE_INVALID" });
      expect(fetcher).toHaveBeenCalledTimes(1);
    }
  });

  it.each([
    { size: 0, pushedAt: null, code: "IMPORT_GITHUB_REPO_EMPTY" },
    { size: 0, pushedAt: "2026-07-15T12:00:00Z", code: "IMPORT_GITHUB_README_MISSING" },
    { size: 42, pushedAt: "2026-07-15T12:00:00Z", code: "IMPORT_GITHUB_README_MISSING" }
  ])("classifies a public repository README 404 as $code", async ({ size, pushedAt, code }) => {
    const source = `https://github.com/acme/repo-${size}-${pushedAt ? "pushed" : "empty"}`;
    const repo = new URL(source).pathname.split("/").at(-1);
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        headers: new Headers({ "content-type": "application/json" }),
        ok: false,
        status: 404,
        json: async () => ({ message: "Not Found" })
      })
      .mockResolvedValueOnce({
        headers: new Headers({ "content-type": "application/json" }),
        ok: true,
        status: 200,
        json: async () => ({
          default_branch: "main",
          full_name: `acme/${repo}`,
          id: 123,
          pushed_at: pushedAt,
          size
        })
      });

    await expect(loadMarkdownSource(source, fetcher)).rejects.toMatchObject({
      code,
      status: 404
    });
    await expect(loadMarkdownSource(source, fetcher)).rejects.toMatchObject({
      code,
      status: 404
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("rejects incomplete GitHub repository metadata instead of guessing empty state", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        headers: new Headers({ "content-type": "application/json" }),
        ok: false,
        status: 404,
        json: async () => ({ message: "Not Found" })
      })
      .mockResolvedValueOnce({
        headers: new Headers({ "content-type": "application/json" }),
        ok: true,
        status: 200,
        json: async () => ({})
      });

    await expect(
      loadMarkdownSource("https://github.com/acme/invalid-metadata", fetcher)
    ).rejects.toMatchObject({ code: "IMPORT_GITHUB_RESPONSE_INVALID", status: 502 });
  });

  it("honestly combines a hidden private repository with not-found", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "application/json" }),
      ok: false,
      status: 404,
      json: async () => ({ message: "Not Found" })
    });

    await expect(
      loadMarkdownSource("https://github.com/acme/private-or-missing", fetcher)
    ).rejects.toMatchObject({
      code: "IMPORT_GITHUB_REPO_UNAVAILABLE",
      message: expect.stringMatching(/not found or is private/i),
      status: 404
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it.each<{ status: number; headers: Record<string, string> }>([
    { status: 403, headers: { "x-ratelimit-remaining": "0" } },
    { status: 403, headers: { "retry-after": "60" } },
    { status: 429, headers: {} }
  ])("maps a proven GitHub API limit ($status) without caching it", async ({ status, headers }) => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({
        "content-type": "application/json",
        ...headers
      }),
      ok: false,
      status,
      json: async () => ({ message: "API rate limit exceeded" })
    });
    const cache = new GitHubReadmeCache();

    for (let attempt = 0; attempt < 2; attempt += 1) {
      await expect(
        loadMarkdownSource("https://github.com/acme/rate-limited", {
          githubCache: cache,
          fetchResponse: async (url) => {
            const response = await fetcher(url);
            return {
              resolvedUrl: url,
              response: {
                abort: vi.fn(),
                body: (async function* body() { yield Buffer.from("{}"); })(),
                headers: response.headers,
                status: response.status
              }
            };
          }
        })
      ).rejects.toMatchObject({ code: "IMPORT_GITHUB_RATE_LIMITED", status: 429 });
    }

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(cache.size).toBe(0);
  });

  it("does not misreport an unproven GitHub 403 as rate limiting", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      headers: new Headers({ "content-type": "application/json" }),
      ok: false,
      status: 403,
      json: async () => ({ message: "Forbidden" })
    });

    await expect(
      loadMarkdownSource("https://github.com/acme/forbidden", fetcher)
    ).rejects.toMatchObject({ code: "IMPORT_UPSTREAM_RESPONSE", status: 502 });
  });

  it("reuses the bounded cache and coalesces concurrent requests", async () => {
    const markdown = "# Cached README";
    const response = {
      headers: new Headers({ "content-type": "application/json" }),
      ok: true,
      json: async () => ({
        content: Buffer.from(markdown).toString("base64"),
        download_url: "https://raw.githubusercontent.com/acme/cached/dev/README.md",
        encoding: "base64",
        name: "README.md",
        path: "README.md"
      })
    };
    let release: ((value: typeof response) => void) | undefined;
    const fetcher = vi.fn((_url: string, _options: unknown) => new Promise<typeof response>((resolve) => { release = resolve; }));
    const cache = new GitHubReadmeCache();
    const first = loadMarkdownSource("https://github.com/acme/cached", { githubCache: cache, fetchResponse: async (url, options) => {
      const fetched = await fetcher(url, options);
      const text = JSON.stringify(await fetched.json());
      return { resolvedUrl: url, response: { abort: vi.fn(), body: (async function* body() { yield Buffer.from(text); })(), headers: fetched.headers, status: 200 } };
    } });
    const second = loadMarkdownSource("https://github.com/ACME/CACHED/", { githubCache: cache, fetchResponse: async (url, options) => {
      const fetched = await fetcher(url, options);
      const text = JSON.stringify(await fetched.json());
      return { resolvedUrl: url, response: { abort: vi.fn(), body: (async function* body() { yield Buffer.from(text); })(), headers: fetched.headers, status: 200 } };
    } });

    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    release?.(response);
    const [firstResult, secondResult] = await Promise.all([first, second]);
    const cachedResult = await loadMarkdownSource("https://github.com/acme/cached", {
      githubCache: cache,
      fetchResponse: vi.fn()
    });

    expect(firstResult).toEqual(secondResult);
    expect(cachedResult).toEqual(firstResult);
    expect(cachedResult.sourceContext).toEqual({
      kind: "github",
      owner: "acme",
      repo: "cached",
      ref: "dev",
      path: "README.md"
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("keeps the shared GitHub request alive when the first caller times out", async () => {
    const cache = new GitHubReadmeCache();
    const payload = {
      content: Buffer.from("# Shared request").toString("base64"),
      download_url: "https://raw.githubusercontent.com/acme/shared/main/README.md",
      encoding: "base64",
      name: "README.md",
      path: "README.md"
    };
    let release: (() => void) | undefined;
    let sharedSignal: AbortSignal | undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const fetchResponse = vi.fn(async (url: string, options: SecureRemoteFetchOptions) => {
      sharedSignal = options.signal;
      await new Promise<void>((resolve, reject) => {
        const onAbort = () => reject(new Error("shared request aborted"));
        if (options.signal.aborted) {
          onAbort();
          return;
        }

        options.signal.addEventListener("abort", onAbort, { once: true });
        gate.then(() => {
          options.signal.removeEventListener("abort", onAbort);
          resolve();
        }, reject);
      });
      return {
        resolvedUrl: url,
        response: {
          abort: vi.fn(),
          body: (async function* body() { yield Buffer.from(JSON.stringify(payload)); })(),
          headers: new Headers({ "content-type": "application/json" }),
          status: 200
        }
      };
    });
    const first = loadMarkdownSource("https://github.com/acme/shared", {
      fetchResponse,
      githubCache: cache,
      githubRequestTimeoutMs: 200,
      timeoutMs: 5
    });

    await expect(first).rejects.toMatchObject({ code: "IMPORT_TIMEOUT" });
    expect(sharedSignal).toBeDefined();
    expect(sharedSignal?.aborted).toBe(false);
    const second = loadMarkdownSource("https://github.com/acme/shared", {
      fetchResponse,
      githubCache: cache,
      githubRequestTimeoutMs: 200,
      timeoutMs: 100
    });
    release?.();

    await expect(second).resolves.toMatchObject({ markdown: "# Shared request" });
    expect(fetchResponse).toHaveBeenCalledTimes(1);
  });

  it("caps distinct in-flight GitHub repositories without caching busy failures", async () => {
    const cache = new GitHubReadmeCache();
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const fetchResponse = vi.fn(async (url: string) => {
      await gate;
      const repo = new URL(url).pathname.split("/").at(-2) ?? "unknown";
      const payload = {
        content: Buffer.from(`# ${repo}`).toString("base64"),
        download_url: `https://raw.githubusercontent.com/acme/${repo}/main/README.md`,
        encoding: "base64",
        name: "README.md",
        path: "README.md"
      };

      return {
        resolvedUrl: url,
        response: {
          abort: vi.fn(),
          body: (async function* body() { yield Buffer.from(JSON.stringify(payload)); })(),
          headers: new Headers({ "content-type": "application/json" }),
          status: 200
        }
      };
    });
    const pending = Array.from({ length: 8 }, (_, index) =>
      loadMarkdownSource(`https://github.com/acme/repo-${index}`, {
        fetchResponse,
        githubCache: cache,
        githubRequestTimeoutMs: 1_000,
        timeoutMs: 1_000
      })
    );

    await expect(
      loadMarkdownSource("https://github.com/acme/repo-9", {
        fetchResponse,
        githubCache: cache,
        githubRequestTimeoutMs: 1_000,
        timeoutMs: 1_000
      })
    ).rejects.toMatchObject({ code: "IMPORT_GITHUB_BUSY", status: 503 });
    expect(cache.size).toBe(0);
    release?.();
    await expect(Promise.all(pending)).resolves.toHaveLength(8);
    expect(fetchResponse).toHaveBeenCalledTimes(8);
  });

  it("rejects invalid base64 and HTML hidden inside GitHub JSON", async () => {
    for (const content of [
      "not base64!",
      "ZE==",
      Buffer.from("<!doctype html><html></html>").toString("base64")
    ]) {
      const fetcher = vi.fn().mockResolvedValue({
        headers: new Headers({ "content-type": "application/json" }),
        ok: true,
        json: async () => ({
          content,
          encoding: "base64",
          name: "README.md",
          path: "README.md"
        })
      });

      await expect(
        loadMarkdownSource(`https://github.com/acme/invalid-${content.length}`, fetcher)
      ).rejects.toMatchObject({
        code: content.startsWith("PCF") ? "IMPORT_HTML_REJECTED" : "IMPORT_GITHUB_RESPONSE_INVALID"
      });
    }
  });

  it("keeps invalid, HTML, and oversized GitHub API responses inside the existing boundary", async () => {
    await expect(
      loadMarkdownSource(
        "https://github.com/acme/invalid-json",
        vi.fn().mockResolvedValue({
          headers: new Headers({ "content-type": "application/json" }),
          ok: true,
          text: async () => "{not-json"
        })
      )
    ).rejects.toMatchObject({ code: "IMPORT_GITHUB_RESPONSE_INVALID" });

    await expect(
      loadMarkdownSource(
        "https://github.com/acme/missing-readme-identity",
        vi.fn().mockResolvedValue({
          headers: new Headers({ "content-type": "application/json" }),
          ok: true,
          json: async () => ({
            content: Buffer.from("# README").toString("base64"),
            encoding: "base64"
          })
        })
      )
    ).rejects.toMatchObject({ code: "IMPORT_GITHUB_RESPONSE_INVALID" });

    await expect(
      loadMarkdownSource(
        "https://github.com/acme/html-api",
        vi.fn().mockResolvedValue({
          headers: new Headers({ "content-type": "text/html" }),
          ok: true,
          text: async () => "<!doctype html>"
        })
      )
    ).rejects.toMatchObject({ code: "IMPORT_UNSUPPORTED_MEDIA_TYPE" });

    await expect(
      loadMarkdownSource("https://github.com/acme/oversized-api", {
        githubCache: new GitHubReadmeCache(),
        fetchResponse: async (url) => ({
          resolvedUrl: url,
          response: {
            abort: vi.fn(),
            body: (async function* body() { yield Buffer.from("{}"); })(),
            headers: new Headers({
              "content-length": "2000001",
              "content-type": "application/json"
            }),
            status: 200
          }
        })
      })
    ).rejects.toMatchObject({ code: "IMPORT_TOO_LARGE", status: 413 });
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
    expect(result.sourceContext).toEqual({
      kind: "github",
      owner: "acme",
      repo: "repo",
      ref: "main",
      path: "README.md"
    });
  });

  it("uses the final public URL as ordinary remote document context after redirects", async () => {
    const result = await loadMarkdownSource("https://example.com/latest", {
      fetchResponse: async () => ({
        resolvedUrl: "https://cdn.example.com/docs/README.md",
        response: {
          abort: vi.fn(),
          body: (async function* body() { yield Buffer.from("# Redirected README"); })(),
          headers: new Headers({ "content-type": "text/markdown" }),
          status: 200
        }
      })
    });

    expect(result.sourceContext).toEqual({
      kind: "remote",
      documentUrl: "https://cdn.example.com/docs/README.md"
    });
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
    expect(result.sourceContext).toBeUndefined();
  });

  it("loads remote sources through the same-origin import api in the browser path", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        markdown: "# Imported through API",
        label: "Remote source",
        resolvedUrl: "https://example.com/readme.md",
        sourceContext: {
          kind: "remote",
          documentUrl: "https://example.com/readme.md"
        }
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
    expect(result.sourceContext).toEqual({
      kind: "remote",
      documentUrl: "https://example.com/readme.md"
    });
  });

  it("normalizes untrusted source context returned by the import api", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        markdown: "# Imported through API",
        label: "Remote source",
        sourceContext: {
          kind: "remote",
          documentUrl: "javascript:alert(1)"
        }
      })
    });

    await expect(
      loadMarkdownSourceViaApi("https://example.com/readme.md", fetcher)
    ).resolves.toEqual({
      markdown: "# Imported through API",
      label: "Remote source"
    });
  });

  it.each([
    { label: "Remote source" },
    { markdown: "# Missing label" },
    { label: "Remote source", markdown: "# README", resolvedUrl: 42 }
  ])("rejects an invalid successful import api payload: %#", async (payload) => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => payload
    });

    await expect(
      loadMarkdownSourceViaApi("https://example.com/readme.md", fetcher)
    ).rejects.toMatchObject({ name: "ImportClientError", status: 200 });
  });

  it("keeps pasted Markdown local without a source context", async () => {
    const fetcher = vi.fn();
    const result = await loadMarkdownSourceViaApi("# Pasted Markdown", fetcher);

    expect(result.sourceContext).toBeUndefined();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("preserves the import error code returned by the same-origin API", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: "IMPORT_GITHUB_README_MISSING",
          error: "The GitHub repository does not have a recognized README file."
        }),
        {
          headers: { "content-type": "application/json" },
          status: 404
        }
      )
    );

    await expect(
      loadMarkdownSourceViaApi("https://github.com/acme/no-readme", fetcher)
    ).rejects.toMatchObject({
      code: "IMPORT_GITHUB_README_MISSING",
      status: 404
    });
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
    expect(result.sourceContext).toEqual({
      kind: "github",
      owner: "acme",
      repo: "repo",
      ref: "main",
      path: "README.md"
    });
  });

  it("uses one deadline across DNS, connection, and response reading", async () => {
    await expect(
      loadMarkdownSource("https://example.com/README.md", {
        timeoutMs: 5,
        secureFetch: {
          requester: vi.fn(() => new Promise<never>(() => undefined)),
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
