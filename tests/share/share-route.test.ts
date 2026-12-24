import { afterEach, describe, expect, it, vi } from "vitest";
import * as shareRoute from "@/app/api/share/route";
import { POST } from "@/app/api/share/route";
import { createShareViaApi } from "@/lib/share/share-client";
import { encodeMarkdownShare } from "@/lib/share/share-codec";
import { getSharedDocument } from "@/lib/share/share-store";
import {
  createSharePostHandler,
  maxShareRequestBodyBytes
} from "@/lib/server/share-route-handler";

const githubSourceContext = {
  kind: "github",
  owner: "acme",
  repo: "docs",
  ref: "main",
  path: "README.md"
} as const;

const allowedShareRateLimit = {
  allowed: true,
  limit: 5,
  policy: "5;w=600, 20;w=86400",
  remaining: 4,
  resetSeconds: 120,
  retryAfterSeconds: 120
};

function shareRequest(body: BodyInit | null, headers: HeadersInit = {}) {
  const init: RequestInit & { duplex: "half" } = {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers
    },
    body,
    duplex: "half"
  };

  return new Request("https://markdownviewer.run/api/share", init);
}

function createTestShareHandler() {
  const createDocument = vi.fn().mockImplementation(
    async (markdown: string, title?: string, sourceContext?: unknown) => ({
      createdAt: "2026-07-17T00:00:00.000Z",
      id: "test-share-id",
      markdown,
      source: "stored" as const,
      sourceContext,
      title: title ?? "Derived title"
    })
  );
  const consumeRateLimit = vi.fn().mockResolvedValue(allowedShareRateLimit);

  return {
    consumeRateLimit,
    createDocument,
    post: createSharePostHandler({ consumeRateLimit, createDocument })
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("share route", () => {
  it("only exports supported Next.js route fields", () => {
    expect(Object.keys(shareRoute).sort()).toEqual(["POST", "runtime"]);
  });

  it("stores Markdown server-side and returns a short share id", async () => {
    const response = await POST(
      new Request("https://markdownviewer.run/api/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          markdown: "# Stored share\n\nThis content is not encoded into the URL."
        })
      })
    );

    expect(response.status).toBe(200);

    const payload = (await response.json()) as { id: string; title: string };

    expect(payload.id).toMatch(/^s_[0-9a-f]{24}_stored-share$/);
    expect(payload.id).not.toContain("md-");
    expect(payload.id.length).toBeLessThan(90);
    expect(payload.title).toBe("Stored share");

    const document = await getSharedDocument(payload.id);

    expect(document).toMatchObject({
      id: payload.id,
      source: "stored",
      title: "Stored share"
    });
    expect(document?.markdown).toContain("not encoded into the URL");
    expect(document).not.toHaveProperty("sourceContext");
  });

  it("sends a normalized remote source context through the share client", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "remote-share-123", title: "Remote share" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    await createShareViaApi("# Remote share", "Remote share", githubSourceContext);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/share",
      expect.objectContaining({
        body: JSON.stringify({
          markdown: "# Remote share",
          title: "Remote share",
          sourceContext: githubSourceContext
        })
      })
    );
  });

  it("stores a valid remote source context with the shared document", async () => {
    const response = await POST(
      new Request("https://markdownviewer.run/api/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          markdown: "# Remote stored share\n\n![Shot](./shot.png)",
          sourceContext: githubSourceContext
        })
      })
    );

    expect(response.status).toBe(200);

    const payload = (await response.json()) as { id: string };
    const document = await getSharedDocument(payload.id);

    expect(document?.sourceContext).toEqual(githubSourceContext);
  });

  it("rejects an explicitly invalid remote source context", async () => {
    const response = await POST(
      new Request("https://markdownviewer.run/api/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          markdown: "# Invalid remote context",
          sourceContext: {
            kind: "remote",
            documentUrl: "javascript:alert(1)"
          }
        })
      })
    );

    expect(response.status).toBe(400);
  });

  it("keeps seeded and legacy shares readable without inventing source context", async () => {
    const seeded = await getSharedDocument("starter-doc");
    const legacy = await getSharedDocument(encodeMarkdownShare("# Legacy share"));

    expect(seeded).toMatchObject({ source: "seeded" });
    expect(seeded).not.toHaveProperty("sourceContext");
    expect(legacy).toMatchObject({ source: "legacy-url", markdown: "# Legacy share" });
    expect(legacy).not.toHaveProperty("sourceContext");
  });

  it("rejects empty share content", async () => {
    const response = await POST(
      new Request("https://markdownviewer.run/api/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ markdown: "   " })
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "SHARE_CONTENT_REQUIRED",
      error: "Add Markdown content before creating a share link."
    });
  });

  it("returns only stable public fields and no-store headers on success", async () => {
    const { createDocument, post } = createTestShareHandler();
    const response = await post(
      shareRequest(JSON.stringify({ markdown: "# Safe", title: 42 }))
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("ratelimit-policy")).toBe("5;w=600, 20;w=86400");
    expect(await response.json()).toEqual({
      id: "test-share-id",
      title: "Derived title"
    });
    expect(createDocument).toHaveBeenCalledWith("# Safe", undefined, undefined);
  });

  it("rejects a declared oversized body without reading it or calling storage", async () => {
    let pulled = false;
    const body = {
      getReader() {
        pulled = true;
        throw new Error("The declared oversized body must not be read.");
      }
    } as unknown as ReadableStream<Uint8Array>;
    const { createDocument, post } = createTestShareHandler();
    const request = {
      body,
      headers: new Headers({
        "content-length": String(maxShareRequestBodyBytes + 1),
        "content-type": "application/json"
      })
    } as Request;
    const response = await post(request);

    expect(response.status).toBe(413);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      code: "SHARE_REQUEST_TOO_LARGE",
      error: "The share request body is too large."
    });
    expect(pulled).toBe(false);
    expect(createDocument).not.toHaveBeenCalled();
  });

  it("cancels an unbounded chunked body as soon as its UTF-8 bytes exceed the cap", async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(maxShareRequestBodyBytes + 1));
      },
      cancel() {
        cancelled = true;
      }
    });
    const { createDocument, post } = createTestShareHandler();
    const response = await post(shareRequest(body as unknown as BodyInit));

    expect(response.status).toBe(413);
    expect(cancelled).toBe(true);
    expect(createDocument).not.toHaveBeenCalled();
  });

  it("accepts a valid JSON envelope exactly at the raw byte limit", async () => {
    const prefix = '{"markdown":"# Exact boundary","padding":"';
    const suffix = '"}';
    const body = `${prefix}${"a".repeat(maxShareRequestBodyBytes - prefix.length - suffix.length)}${suffix}`;
    const { createDocument, post } = createTestShareHandler();
    const response = await post(shareRequest(body));

    expect(new TextEncoder().encode(body)).toHaveLength(maxShareRequestBodyBytes);
    expect(response.status).toBe(200);
    expect(createDocument).toHaveBeenCalledOnce();
  });

  it("counts multibyte JSON by UTF-8 bytes and includes unknown fields in the budget", async () => {
    const body = JSON.stringify({
      markdown: "# Small",
      padding: "汉".repeat(Math.ceil(maxShareRequestBodyBytes / 3))
    });
    const { createDocument, post } = createTestShareHandler();
    const response = await post(shareRequest(body));

    expect(body.length).toBeLessThan(maxShareRequestBodyBytes);
    expect(new TextEncoder().encode(body).byteLength).toBeGreaterThan(maxShareRequestBodyBytes);
    expect(response.status).toBe(413);
    expect(createDocument).not.toHaveBeenCalled();
  });

  it.each([
    ["malformed JSON", "{"],
    ["null root", "null"],
    ["array root", "[]"],
    ["primitive root", "42"]
  ])("returns SHARE_INVALID_JSON for %s", async (_label, body) => {
    const { createDocument, post } = createTestShareHandler();
    const response = await post(shareRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "SHARE_INVALID_JSON",
      error: "Share requests must include a JSON object body."
    });
    expect(createDocument).not.toHaveBeenCalled();
  });

  it("accepts application suffix JSON and rejects other media types", async () => {
    const accepted = createTestShareHandler();
    const acceptedResponse = await accepted.post(
      shareRequest(JSON.stringify({ markdown: "# Problem JSON" }), {
        "content-type": "application/problem+json; charset=utf-8"
      })
    );
    const rejected = createTestShareHandler();
    const rejectedResponse = await rejected.post(
      shareRequest(JSON.stringify({ markdown: "# Plain" }), {
        "content-type": "text/plain"
      })
    );

    expect(acceptedResponse.status).toBe(200);
    expect(rejectedResponse.status).toBe(415);
    expect(await rejectedResponse.json()).toEqual({
      code: "SHARE_UNSUPPORTED_REQUEST_MEDIA_TYPE",
      error: "Share requests must use application/json."
    });
    expect(rejected.createDocument).not.toHaveBeenCalled();
  });

  it("returns stable validation codes for missing, oversized, and invalid content", async () => {
    const cases = [
      {
        body: {},
        code: "SHARE_CONTENT_REQUIRED",
        status: 400
      },
      {
        body: { markdown: "x".repeat(500_001) },
        code: "SHARE_CONTENT_TOO_LARGE",
        status: 413
      },
      {
        body: {
          markdown: "# Invalid context",
          sourceContext: { kind: "remote", documentUrl: "javascript:alert(1)" }
        },
        code: "SHARE_SOURCE_CONTEXT_INVALID",
        status: 400
      }
    ] as const;

    for (const testCase of cases) {
      const { createDocument, post } = createTestShareHandler();
      const response = await post(shareRequest(JSON.stringify(testCase.body)));

      expect(response.status).toBe(testCase.status);
      expect(await response.json()).toMatchObject({ code: testCase.code });
      expect(createDocument).not.toHaveBeenCalled();
    }
  });

  it("fails closed before storage when rate limiting rejects or is unavailable", async () => {
    const createDocument = vi.fn();
    const rejected = createSharePostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue({
        allowed: false,
        limit: 5,
        policy: "5;w=600, 20;w=86400",
        remaining: 0,
        resetSeconds: 77,
        retryAfterSeconds: 77
      }),
      createDocument
    });
    const rejectedResponse = await rejected(
      shareRequest(JSON.stringify({ markdown: "# Rejected" }))
    );
    const unavailable = createSharePostHandler({
      consumeRateLimit: vi.fn().mockRejectedValue(new Error("database secret leaked")),
      createDocument
    });
    const unavailableResponse = await unavailable(
      shareRequest(JSON.stringify({ markdown: "# Unavailable" }))
    );

    expect(rejectedResponse.status).toBe(429);
    expect(rejectedResponse.headers.get("retry-after")).toBe("77");
    expect(await rejectedResponse.json()).toMatchObject({ code: "SHARE_RATE_LIMITED" });
    expect(unavailableResponse.status).toBe(503);
    expect(await unavailableResponse.json()).toEqual({
      code: "SHARE_RATE_LIMIT_UNAVAILABLE",
      error: "Share creation is temporarily unavailable."
    });
    expect(createDocument).not.toHaveBeenCalled();
  });

  it("normalizes storage failures without leaking their message", async () => {
    const createDocument = vi.fn().mockRejectedValue(
      new Error("blob failed with token super-secret")
    );
    const post = createSharePostHandler({
      consumeRateLimit: vi.fn().mockResolvedValue(allowedShareRateLimit),
      createDocument
    });
    const response = await post(
      shareRequest(JSON.stringify({ markdown: "# Storage" }))
    );
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload).toEqual({
      code: "SHARE_STORAGE_UNAVAILABLE",
      error: "Share storage is temporarily unavailable."
    });
    expect(JSON.stringify(payload)).not.toContain("super-secret");
  });
});
