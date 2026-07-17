import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/share/route";
import { createShareViaApi } from "@/lib/share/share-client";
import { encodeMarkdownShare } from "@/lib/share/share-codec";
import { getSharedDocument } from "@/lib/share/share-store";

const githubSourceContext = {
  kind: "github",
  owner: "acme",
  repo: "docs",
  ref: "main",
  path: "README.md"
} as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("share route", () => {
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

    expect(payload.id).toMatch(/^stored-share-[a-z0-9_-]+$/);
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
      error: "Add Markdown content before creating a share link."
    });
  });
});
