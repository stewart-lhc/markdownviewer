import { afterEach, describe, expect, it, vi } from "vitest";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  vi.resetModules();
  vi.restoreAllMocks();
});

describe("share store credentials", () => {
  it("uses Vercel Blob when only the OIDC store id is configured", async () => {
    let storedPayload = "";
    const put = vi.fn(async (_pathname: string, body: string) => {
      storedPayload = body;
      return { url: "https://example.public.blob.vercel-storage.com/shares/test.json" };
    });
    const get = vi.fn(async () => ({
      statusCode: 200,
      stream: new Response(storedPayload).body
    }));

    vi.doMock("@vercel/blob", () => ({ get, put }));

    process.env.VERCEL = "1";
    process.env.BLOB_STORE_ID = "store_test";
    delete process.env.BLOB_READ_WRITE_TOKEN;

    const { createSharedDocument, getSharedDocument } = await import("@/lib/share/share-store");
    const sourceContext = {
      kind: "github",
      owner: "acme",
      repo: "docs",
      ref: "main",
      path: "README.md"
    } as const;
    const created = await createSharedDocument("# OIDC share\n\nStored with store id.", undefined, sourceContext);
    const loaded = await getSharedDocument(created.id);

    expect(put).toHaveBeenCalledWith(
      `shares/${created.id}.json`,
      expect.any(String),
      expect.objectContaining({ access: "public" })
    );
    expect(get).toHaveBeenCalledWith(`shares/${created.id}.json`, { access: "public" });
    expect(loaded).toMatchObject({
      id: created.id,
      source: "stored",
      title: "OIDC share",
      sourceContext
    });
    expect(JSON.parse(storedPayload)).toMatchObject({ sourceContext });
  });

  it("reads stored JSON created before source context was added", async () => {
    const storedPayload = JSON.stringify({
      createdAt: "2026-07-01T00:00:00.000Z",
      contentHash: "legacy-hash",
      id: "old-stored-share",
      markdown: "# Old stored share",
      title: "Old stored share"
    });
    const get = vi.fn(async () => ({
      statusCode: 200,
      stream: new Response(storedPayload).body
    }));

    vi.doMock("@vercel/blob", () => ({ get, put: vi.fn() }));

    process.env.VERCEL = "1";
    process.env.BLOB_STORE_ID = "store_test";
    delete process.env.BLOB_READ_WRITE_TOKEN;

    const { getSharedDocument } = await import("@/lib/share/share-store");
    const loaded = await getSharedDocument("old-stored-share");

    expect(loaded).toMatchObject({
      id: "old-stored-share",
      source: "stored",
      title: "Old stored share"
    });
    expect(loaded).not.toHaveProperty("sourceContext");
  });
});
