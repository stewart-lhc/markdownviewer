import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const worker = readFileSync("public/sw.js", "utf8");

function runFetch(path: string, response: Response, mode = "navigate") {
  const cache = { match: vi.fn(async () => undefined), put: vi.fn(async () => {}) };
  const pending: Promise<unknown>[] = [];
  const origin = "https://example.test";
  let fetchHandler: (event: unknown) => void;
  let result: Promise<Response>;
  runInNewContext(worker, {
    self: {
      location: { origin },
      addEventListener(name: string, handler: typeof fetchHandler) {
        if (name === "fetch") fetchHandler = handler;
      }
    },
    URL,
    caches: { open: async () => cache },
    fetch: async () => response
  });
  fetchHandler!({
    request: { method: "GET", mode, url: origin + path },
    respondWith(promise: Promise<Response>) { result = promise; },
    waitUntil(promise: Promise<unknown>) { pending.push(promise); }
  });
  return { cache, pending, result: result! };
}

describe("PWA cache writes", () => {
  it.each([["/", "navigate"], ["/_next/static/chunks/app.js", "cors"]])(
    "returns %s while its cache write is still pending",
    async (path, mode) => {
      const response = new Response("live");
      const { result, pending, cache } = runFetch(path, response, mode);
      let finish!: () => void;
      cache.put.mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
      expect(await result).toBe(response);
      expect(pending).toHaveLength(1);
      await vi.waitFor(() => expect(cache.put).toHaveBeenCalledOnce());
      finish();
      await Promise.all(pending);
    }
  );

  it("never stores a no-store response", async () => {
    const response = new Response("private", { headers: { "Cache-Control": "private, no-store" } });
    const { result, pending, cache } = runFetch("/share/example", response);
    expect(await result).toBe(response);
    expect(pending).toHaveLength(0);
    expect(cache.put).not.toHaveBeenCalled();
  });
});
