import { afterEach, describe, expect, it, vi } from "vitest";
import * as importRoute from "@/app/api/import/route";
import { POST } from "@/app/api/import/route";
import { importError } from "@/lib/server/import-errors";
import {
  createImportPostHandler,
  maxImportRequestBodyBytes
} from "@/lib/server/import-route-handler";

const allowedRateLimit = {
  allowed: true,
  limit: 20,
  remaining: 19,
  resetSeconds: 42,
  retryAfterSeconds: 42
};

function request(body: string, headers: HeadersInit = {}) {
  return new Request("https://markdownviewer.run/api/import", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers
    },
    body
  });
}

describe("import api route", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("only exports supported Next.js route fields", () => {
    expect(Object.keys(importRoute).sort()).toEqual(["POST", "runtime"]);
  });

  it("fetches remote Markdown server-side and returns a normalized payload", async () => {
    const loadSource = vi.fn().mockResolvedValue({
      label: "Remote source",
      markdown: "# Server imported",
      resolvedUrl: "https://example.com/readme.md",
      sourceContext: {
        kind: "remote",
        documentUrl: "https://example.com/readme.md"
      }
    });
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
      loadSource
    });
    const response = await post(
      request(JSON.stringify({ source: "https://example.com/readme.md" }))
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      label: "Remote source",
      markdown: "# Server imported",
      resolvedUrl: "https://example.com/readme.md",
      sourceContext: {
        kind: "remote",
        documentUrl: "https://example.com/readme.md"
      }
    });
    expect(response.headers.get("ratelimit-remaining")).toBe("19");
    expect(loadSource).toHaveBeenCalledWith("https://example.com/readme.md");
  });

  it("returns a stable error for blocked local imports without leaking the source", async () => {
    const loadSource = vi.fn().mockRejectedValue(
      importError(
        "IMPORT_URL_BLOCKED",
        "Only public HTTP(S) Markdown URLs can be imported.",
        403
      )
    );
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
      loadSource
    });
    const response = await post(
      request(JSON.stringify({ source: "http://localhost/private-roadmap.md" }))
    );
    const payload = await response.json();

    expect(response.status).toBe(403);
    expect(payload).toEqual({
      code: "IMPORT_URL_BLOCKED",
      error: "Only public HTTP(S) Markdown URLs can be imported."
    });
    expect(JSON.stringify(payload)).not.toContain("private-roadmap");
  });

  it("stops reading an oversized request body before calling the loader", async () => {
    const loadSource = vi.fn();
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
      loadSource
    });
    const response = await post(
      request("x".repeat(maxImportRequestBodyBytes + 1))
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      code: "IMPORT_REQUEST_TOO_LARGE",
      error: "The import request body is too large."
    });
    expect(loadSource).not.toHaveBeenCalled();
  });

  it("requires JSON and keeps the server import endpoint URL-only", async () => {
    const loadSource = vi.fn();
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
      loadSource
    });
    const unsupported = await post(
      request("source=https://example.com/README.md", { "content-type": "text/plain" })
    );
    const pasted = await post(
      request(JSON.stringify({ source: "# Pasted Markdown stays in the browser" }))
    );

    expect(unsupported.status).toBe(415);
    expect(await unsupported.json()).toEqual({
      code: "IMPORT_UNSUPPORTED_REQUEST_MEDIA_TYPE",
      error: "Import requests must use application/json."
    });
    expect(pasted.status).toBe(400);
    expect(await pasted.json()).toMatchObject({ code: "IMPORT_SOURCE_REQUIRED" });
    expect(loadSource).not.toHaveBeenCalled();
  });

  it.each(["null", "[]", "42"])(
    "returns a stable client error for a non-object JSON body: %s",
    async (body) => {
      const loadSource = vi.fn();
      const post = createImportPostHandler({
        consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
        loadSource
      });
      const response = await post(request(body));

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "IMPORT_SOURCE_REQUIRED" });
      expect(loadSource).not.toHaveBeenCalled();
    }
  );

  it("rejects an oversized source field even when the JSON envelope is below its cap", async () => {
    const loadSource = vi.fn();
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
      loadSource
    });
    const response = await post(
      request(JSON.stringify({ source: `https://example.com/${"a".repeat(4_100)}.md` }))
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: "IMPORT_REQUEST_TOO_LARGE" });
    expect(loadSource).not.toHaveBeenCalled();
  });

  it("normalizes unexpected loader failures without leaking their message", async () => {
    const loadSource = vi.fn().mockRejectedValue(
      new Error("upstream exposed https://example.com/private-roadmap.md?token=secret")
    );
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedRateLimit),
      loadSource
    });
    const response = await post(
      request(JSON.stringify({ source: "https://example.com/readme.md" }))
    );
    const payload = await response.json();

    expect(response.status).toBe(502);
    expect(payload).toEqual({
      code: "IMPORT_FETCH_FAILED",
      error: "Failed to fetch the requested Markdown source."
    });
    expect(JSON.stringify(payload)).not.toContain("private-roadmap");
    expect(JSON.stringify(payload)).not.toContain("secret");
  });

  it("returns 429 and standard rate-limit headers before reading or fetching", async () => {
    const loadSource = vi.fn();
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue({
        allowed: false,
        limit: 20,
        remaining: 0,
        resetSeconds: 17,
        retryAfterSeconds: 17
      }),
      loadSource
    });
    const response = await post(
      request(JSON.stringify({ source: "https://example.com/readme.md" }))
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("ratelimit-limit")).toBe("20");
    expect(response.headers.get("ratelimit-remaining")).toBe("0");
    expect(response.headers.get("ratelimit-reset")).toBe("17");
    expect(response.headers.get("retry-after")).toBe("17");
    expect(await response.json()).toEqual({
      code: "IMPORT_RATE_LIMITED",
      error: "Too many remote imports. Try again shortly."
    });
    expect(loadSource).not.toHaveBeenCalled();
  });

  it("fails closed when the persistent rate limiter is unavailable", async () => {
    const loadSource = vi.fn();
    const post = createImportPostHandler({
      consumeRateLimit: vi.fn().mockRejectedValue(
        importError(
          "IMPORT_RATE_LIMIT_UNAVAILABLE",
          "Remote import is temporarily unavailable.",
          503
        )
      ),
      loadSource
    });
    const response = await post(
      request(JSON.stringify({ source: "https://example.com/readme.md" }))
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      code: "IMPORT_RATE_LIMIT_UNAVAILABLE",
      error: "Remote import is temporarily unavailable."
    });
    expect(loadSource).not.toHaveBeenCalled();
  });

  it("wires the production route to fail closed when persistent storage is missing", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("POSTGRES_URL", "");
    vi.stubEnv("IMPORT_RATE_LIMIT_SECRET", "");
    const response = await POST(
      request(
        JSON.stringify({ source: "https://example.com/readme.md" }),
        { "x-vercel-forwarded-for": "203.0.113.18" }
      )
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      code: "IMPORT_RATE_LIMIT_UNAVAILABLE",
      error: "Remote import is temporarily unavailable."
    });
  });
});
