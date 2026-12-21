import { createHash } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalEnv = { ...process.env };
const temporaryDirectories = new Set<string>();
const maxStoredShareBytes = 4 * 1024 * 1024;

function hash(markdown: string) {
  return createHash("sha256").update(markdown).digest("hex");
}

function storedPayload(id: string, markdown = "# Stored share") {
  return JSON.stringify({
    createdAt: "2026-07-01T00:00:00.000Z",
    contentHash: hash(markdown),
    id,
    markdown,
    title: "Stored share"
  });
}

function blobResult(
  id: string,
  payload: string,
  options: { size?: number; stream?: ReadableStream<Uint8Array> } = {}
) {
  return {
    statusCode: 200 as const,
    stream: options.stream ?? new Response(payload).body,
    blob: {
      pathname: `shares/${id}.json`,
      size: options.size ?? new TextEncoder().encode(payload).byteLength
    }
  };
}

function configureBlob() {
  process.env.VERCEL = "1";
  process.env.BLOB_STORE_ID = "store_test";
  delete process.env.BLOB_READ_WRITE_TOKEN;
}

function configureLocal(name: string) {
  const directory = path.join(os.tmpdir(), "markdownviewer-share-store-tests", `${name}-${crypto.randomUUID()}`);
  delete process.env.VERCEL;
  delete process.env.BLOB_STORE_ID;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY = directory;
  temporaryDirectories.add(directory);
  return directory;
}

afterEach(async () => {
  process.env = { ...originalEnv };
  vi.resetModules();
  vi.restoreAllMocks();

  await Promise.all(
    [...temporaryDirectories].map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  );
  temporaryDirectories.clear();
});

describe("share store hardening", () => {
  it("creates a non-overlapping share id with a full 96-bit lowercase hex token", async () => {
    const put = vi.fn().mockResolvedValue({ url: "https://blob.example/share.json" });
    vi.doMock("@vercel/blob", () => ({ get: vi.fn(), put }));
    configureBlob();

    const { createSharedDocument } = await import("@/lib/share/share-store");
    const created = await createSharedDocument("# A title");

    expect(created.id).toMatch(/^s_[0-9a-f]{24}_a-title$/);
    expect(created.id.split("_")[1]).toHaveLength(24);
    expect(put).toHaveBeenCalledOnce();
  });

  it("attempts a Blob write only once and exposes a stable internal storage error", async () => {
    const put = vi.fn().mockRejectedValue(new Error("token=super-secret"));
    vi.doMock("@vercel/blob", () => ({ get: vi.fn(), put }));
    configureBlob();

    const { createSharedDocument } = await import("@/lib/share/share-store");

    await expect(createSharedDocument("# One attempt")).rejects.toMatchObject({
      code: "SHARE_STORAGE_UNAVAILABLE",
      message: "Share storage is temporarily unavailable."
    });
    expect(put).toHaveBeenCalledOnce();
  });

  it("uses Vercel Blob with store-id credentials and verifies a valid stored record", async () => {
    let payload = "";
    let pathname = "";
    const put = vi.fn(async (nextPathname: string, body: string) => {
      pathname = nextPathname;
      payload = body;
      return { url: "https://blob.example/share.json" };
    });
    const get = vi.fn(async () =>
      blobResult(pathname.slice("shares/".length, -".json".length), payload)
    );
    vi.doMock("@vercel/blob", () => ({ get, put }));
    configureBlob();

    const { createSharedDocument, getSharedDocument } = await import("@/lib/share/share-store");
    const sourceContext = {
      kind: "github",
      owner: "acme",
      repo: "docs",
      ref: "main",
      path: "README.md"
    } as const;
    const created = await createSharedDocument("# OIDC share", undefined, sourceContext);
    const loaded = await getSharedDocument(created.id);

    expect(put).toHaveBeenCalledWith(
      `shares/${created.id}.json`,
      expect.any(String),
      expect.objectContaining({ access: "public", allowOverwrite: false })
    );
    expect(get).toHaveBeenCalledWith(`shares/${created.id}.json`, { access: "public" });
    expect(loaded).toMatchObject({
      id: created.id,
      source: "stored",
      title: "OIDC share",
      sourceContext
    });
    expect(JSON.parse(payload)).toMatchObject({ sourceContext });
  });

  it("cancels an oversized Blob response rejected from metadata", async () => {
    const id = "s_00112233445566778899aabb_large";
    let cancelled = false;
    const stream = {
      async cancel() {
        cancelled = true;
      }
    } as unknown as ReadableStream<Uint8Array>;
    const get = vi.fn().mockResolvedValue({
      statusCode: 200,
      blob: { pathname: `shares/${id}.json`, size: maxStoredShareBytes + 1 },
      stream
    });
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(cancelled).toBe(true);
  });

  it("best-effort cancels a Blob response with an unexpected status", async () => {
    const id = "s_00112233445566778899aabb_status";
    const cancel = vi.fn().mockResolvedValue(undefined);
    const get = vi.fn().mockResolvedValue({
      statusCode: 502,
      blob: { pathname: `shares/${id}.json`, size: 0 },
      stream: { cancel }
    });
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels a Blob stream that exceeds the byte limit despite small metadata", async () => {
    const id = "s_00112233445566778899aabb_stream";
    let reads = 0;
    let cancelled = false;
    const reader = {
      async read() {
        reads += 1;
        return reads === 1
          ? { done: false, value: new Uint8Array(maxStoredShareBytes + 1) }
          : { done: true, value: undefined };
      },
      async cancel() {
        cancelled = true;
      }
    };
    const stream = { getReader: () => reader } as unknown as ReadableStream<Uint8Array>;
    const get = vi.fn().mockResolvedValue(
      blobResult(id, "", { size: 1, stream })
    );
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(cancelled).toBe(true);
  });

  it("checks local file size before bounded streaming", async () => {
    const directory = configureLocal("local-size");
    const id = "s_00112233445566778899aabb_local";
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, `${id}.json`), Buffer.alloc(maxStoredShareBytes + 1));

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
  });

  it("reads a valid local record from the configured directory", async () => {
    const directory = configureLocal("local-valid");
    const id = "s_00112233445566778899aabb_local-valid";
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, `${id}.json`), storedPayload(id), "utf8");

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toMatchObject({
      id,
      source: "stored"
    });
  });

  it("rejects a Blob whose returned pathname does not match the requested id", async () => {
    const id = "s_00112233445566778899aabb_pathname";
    const payload = storedPayload(id);
    const cancel = vi.fn().mockResolvedValue(undefined);
    const get = vi.fn().mockResolvedValue({
      ...blobResult(id, payload),
      stream: { cancel },
      blob: {
        pathname: "shares/s_ffeeddccbbaa998877665544_other.json",
        size: new TextEncoder().encode(payload).byteLength
      }
    });
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it.each([
    ["mismatched id", { id: "s_ffeeddccbbaa998877665544_other" }],
    ["wrong content hash", { contentHash: "0".repeat(64) }],
    ["oversized markdown", { markdown: "x".repeat(500_001) }],
    ["oversized title", { title: "x".repeat(121) }],
    ["invalid created timestamp", { createdAt: "not-an-iso-timestamp" }],
    ["invalid source context", { sourceContext: { kind: "remote", documentUrl: "javascript:alert(1)" } }]
  ])("rejects stored records with %s", async (_label, override) => {
    const id = "s_00112233445566778899aabb_integrity";
    const base = JSON.parse(storedPayload(id)) as Record<string, unknown>;
    const payload = JSON.stringify({ ...base, ...override });
    const get = vi.fn().mockResolvedValue(blobResult(id, payload));
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
  });

  it("reads historical 48-bit stored ids after verifying their content hash", async () => {
    const id = "old-stored-share-abc123_-";
    const payload = storedPayload(id, "# Historical stored share");
    const get = vi.fn().mockResolvedValue(blobResult(id, payload));
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toMatchObject({
      id,
      markdown: "# Historical stored share",
      source: "stored"
    });
  });

  it("rejects path-like ids before storage while keeping seeded ids readable", async () => {
    const get = vi.fn();
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument("../secret")).resolves.toBeNull();
    await expect(getSharedDocument("s_00112233445566778899aabb_..\\secret")).resolves.toBeNull();
    await expect(getSharedDocument("starter-doc")).resolves.toMatchObject({ source: "seeded" });
    expect(get).not.toHaveBeenCalled();
  });

  it("prefers an exact stored object for an ambiguous md-* id, then falls back to legacy decoding", async () => {
    const id = "md-abcdefgh";
    const payload = storedPayload(id, "# Exact stored object");
    const decodeMarkdownShare = vi.fn(
      (value: string) => value === id ? "# Legacy decoded object" : null
    );
    const get = vi.fn()
      .mockResolvedValueOnce(blobResult(id, payload))
      .mockResolvedValueOnce(null);
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    vi.doMock("@/lib/share/share-codec", () => ({ decodeMarkdownShare }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toMatchObject({
      markdown: "# Exact stored object",
      source: "stored"
    });
    await expect(getSharedDocument(id)).resolves.toMatchObject({
      markdown: "# Legacy decoded object",
      source: "legacy-url"
    });
    expect(decodeMarkdownShare).toHaveBeenCalledOnce();
  });

  it("does not decode an ambiguous legacy id after a Blob read error", async () => {
    const id = "md-abcdefgh";
    const decodeMarkdownShare = vi.fn().mockReturnValue("# Legacy decoded object");
    const get = vi.fn().mockRejectedValue(new Error("Blob authentication failed"));
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    vi.doMock("@/lib/share/share-codec", () => ({ decodeMarkdownShare }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(decodeMarkdownShare).not.toHaveBeenCalled();
  });

  it("does not decode an ambiguous legacy id when its exact Blob is invalid", async () => {
    const id = "md-abcdefgh";
    const payload = JSON.stringify({
      ...JSON.parse(storedPayload(id)),
      contentHash: "0".repeat(64)
    });
    const decodeMarkdownShare = vi.fn().mockReturnValue("# Legacy decoded object");
    const get = vi.fn().mockResolvedValue(blobResult(id, payload));
    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));
    vi.doMock("@/lib/share/share-codec", () => ({ decodeMarkdownShare }));
    configureBlob();

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(decodeMarkdownShare).not.toHaveBeenCalled();
  });

  it("does not decode an ambiguous legacy id when its exact local file is corrupt", async () => {
    const directory = configureLocal("local-corrupt");
    const id = "md-abcdefgh";
    const decodeMarkdownShare = vi.fn().mockReturnValue("# Legacy decoded object");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, `${id}.json`), "{", "utf8");
    vi.doMock("@/lib/share/share-codec", () => ({ decodeMarkdownShare }));

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toBeNull();
    expect(decodeMarkdownShare).not.toHaveBeenCalled();
  });

  it("decodes an ambiguous legacy id only after an exact local ENOENT", async () => {
    const directory = configureLocal("local-enoent");
    const id = "md-abcdefgh";
    const decodeMarkdownShare = vi.fn().mockReturnValue("# Legacy decoded object");
    vi.doMock("@/lib/share/share-codec", () => ({ decodeMarkdownShare }));

    const { getSharedDocument } = await import("@/lib/share/share-store");

    await expect(getSharedDocument(id)).resolves.toMatchObject({
      markdown: "# Legacy decoded object",
      source: "legacy-url"
    });
    expect(decodeMarkdownShare).toHaveBeenCalledOnce();
  });

  it.each([
    ["empty", "   ", "SHARE_CONTENT_REQUIRED", 400],
    ["oversized", "x".repeat(500_001), "SHARE_CONTENT_TOO_LARGE", 413]
  ])("returns a structured error for %s Markdown", async (_label, markdown, code, status) => {
    const put = vi.fn();
    vi.doMock("@vercel/blob", () => ({ get: vi.fn(), put }));
    configureBlob();

    const { createSharedDocument } = await import("@/lib/share/share-store");

    await expect(createSharedDocument(markdown)).rejects.toMatchObject({
      code,
      status
    });
    expect(put).not.toHaveBeenCalled();
  });
});

describe("stored share id contract", () => {
  it.each([
    ["s_00112233445566778899aabb_valid-slug", true],
    ["old-title-abc123_-", true],
    ["md-abcdefgh", true],
    ["starter-doc", false],
    ["../share", false],
    ["s_00112233445566778899aab_not-enough-entropy", false],
    ["s_00112233445566778899AABB_uppercase", false]
  ])("validates %s as %s", async (value, expected) => {
    const { isStoredShareIdCandidate } = await import("@/lib/share/share-id");
    expect(isStoredShareIdCandidate(value)).toBe(expected);
  });
});
