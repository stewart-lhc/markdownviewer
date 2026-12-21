import { describe, expect, it, vi } from "vitest";
import {
  createPinnedLookup,
  fetchPublicResponse,
  isPinnedSocketAddress,
  readBoundedBody,
  type AddressResolver,
  type PinnedRequester,
  type RemoteHttpResponse
} from "@/lib/server/secure-remote-fetch";

const publicAddress = { address: "93.184.216.34", family: 4 as const };

function emptyBody() {
  return (async function* body() {
    yield new Uint8Array();
  })();
}

function response(
  status: number,
  headers: HeadersInit = {},
  body: RemoteHttpResponse["body"] = emptyBody()
) {
  return {
    abort: vi.fn(),
    body,
    headers: new Headers(headers),
    status
  } satisfies RemoteHttpResponse;
}

describe("secure remote fetch", () => {
  it("accepts only the pinned socket address, including normalized IP forms", () => {
    expect(isPinnedSocketAddress("::ffff:93.184.216.34", publicAddress)).toBe(true);
    expect(isPinnedSocketAddress("93.184.216.35", publicAddress)).toBe(false);
    expect(
      isPinnedSocketAddress("2606:4700::1111", {
        address: "2606:4700:0:0:0:0:0:1111",
        family: 6
      })
    ).toBe(true);
  });

  it("blocks a hostname when DNS returns any private or reserved target", async () => {
    const resolver: AddressResolver = vi.fn().mockResolvedValue([
      publicAddress,
      { address: "10.0.0.7", family: 4 }
    ]);
    const requester = vi.fn();
    const controller = new AbortController();

    await expect(
      fetchPublicResponse("https://example.com/README.md", {
        requester,
        resolver,
        signal: controller.signal
      })
    ).rejects.toMatchObject({ code: "IMPORT_DNS_BLOCKED", status: 403 });
    expect(requester).not.toHaveBeenCalled();
  });

  it.each([
    { address: "fc00::7", family: 6 as const },
    { address: "3fff::7", family: 6 as const },
    { address: "4000::7", family: 6 as const }
  ])("blocks DNS-resolved non-global IPv6 target $address", async (blockedAddress) => {
    const requester = vi.fn();

    await expect(
      fetchPublicResponse("https://ipv6.example/README.md", {
        requester,
        resolver: vi.fn().mockResolvedValue([blockedAddress]),
        signal: new AbortController().signal
      })
    ).rejects.toMatchObject({ code: "IMPORT_DNS_BLOCKED", status: 403 });
    expect(requester).not.toHaveBeenCalled();
  });

  it("pins the validated address so a later DNS rebind cannot change the connection target", async () => {
    const resolver = vi
      .fn()
      .mockResolvedValueOnce([publicAddress])
      .mockResolvedValueOnce([{ address: "127.0.0.1", family: 4 }]);
    const requester: PinnedRequester = vi.fn().mockResolvedValue(
      response(200, { "content-type": "text/plain" })
    );
    const controller = new AbortController();

    await fetchPublicResponse("https://rebind.example/README.md", {
      requester,
      resolver,
      signal: controller.signal
    });

    expect(resolver).toHaveBeenCalledTimes(1);
    expect(requester).toHaveBeenCalledWith(
      expect.objectContaining({ hostname: "rebind.example" }),
      publicAddress,
      controller.signal
    );

    const callback = vi.fn();
    createPinnedLookup(publicAddress)("rebind.example", {}, callback);
    expect(callback).toHaveBeenCalledWith(null, publicAddress.address, 4);
  });

  it("rejects non-success statuses by default but can return explicitly accepted statuses", async () => {
    const rejected = response(404, { "content-type": "application/json" });
    const accepted = response(404, { "content-type": "application/json" });
    const requester = vi.fn().mockResolvedValueOnce(rejected).mockResolvedValueOnce(accepted);
    const baseOptions = {
      requester,
      resolver: vi.fn().mockResolvedValue([publicAddress]),
      signal: new AbortController().signal
    };

    await expect(
      fetchPublicResponse("https://api.github.com/repos/acme/missing/readme", baseOptions)
    ).rejects.toMatchObject({ code: "IMPORT_UPSTREAM_RESPONSE" });
    expect(rejected.abort).toHaveBeenCalledTimes(1);

    const result = await fetchPublicResponse(
      "https://api.github.com/repos/acme/missing/readme",
      { ...baseOptions, acceptedStatuses: [404] }
    );

    expect(result.response).toBe(accepted);
    expect(accepted.abort).not.toHaveBeenCalled();
  });

  it("blocks a redirect to a private address before the second request", async () => {
    const firstResponse = response(302, { location: "http://127.0.0.1/admin" });
    const requester = vi.fn().mockResolvedValue(firstResponse);
    const controller = new AbortController();

    await expect(
      fetchPublicResponse("https://example.com/README.md", {
        requester,
        resolver: vi.fn().mockResolvedValue([publicAddress]),
        signal: controller.signal
      })
    ).rejects.toMatchObject({ code: "IMPORT_URL_BLOCKED", status: 403 });
    expect(requester).toHaveBeenCalledTimes(1);
    expect(firstResponse.abort).toHaveBeenCalledTimes(1);
  });

  it("re-resolves every redirect and blocks a hostname that changes to private DNS", async () => {
    const firstResponse = response(302, {
      location: "https://redirected.example/README.md"
    });
    const requester = vi.fn().mockResolvedValue(firstResponse);
    const resolver = vi
      .fn()
      .mockResolvedValueOnce([publicAddress])
      .mockResolvedValueOnce([{ address: "169.254.169.254", family: 4 }]);
    const controller = new AbortController();

    await expect(
      fetchPublicResponse("https://example.com/README.md", {
        requester,
        resolver,
        signal: controller.signal
      })
    ).rejects.toMatchObject({ code: "IMPORT_DNS_BLOCKED", status: 403 });
    expect(resolver).toHaveBeenCalledTimes(2);
    expect(requester).toHaveBeenCalledTimes(1);
  });

  it("rejects redirect loops", async () => {
    const requester = vi.fn().mockImplementation(async (url: URL) =>
      response(302, {
        location: url.pathname === "/a.md"
          ? "https://example.com/b.md"
          : "https://example.com/a.md"
      })
    );
    const controller = new AbortController();

    await expect(
      fetchPublicResponse("https://example.com/a.md", {
        requester,
        resolver: vi.fn().mockResolvedValue([publicAddress]),
        signal: controller.signal
      })
    ).rejects.toMatchObject({ code: "IMPORT_REDIRECT_LOOP" });
    expect(requester).toHaveBeenCalledTimes(2);
  });

  it("rejects redirects beyond the configured cap", async () => {
    const requester = vi.fn().mockImplementation(async (url: URL) => {
      const step = Number(url.pathname.match(/\d+/)?.[0] ?? 0);
      return response(302, { location: `https://example.com/${step + 1}.md` });
    });
    const controller = new AbortController();

    await expect(
      fetchPublicResponse("https://example.com/0.md", {
        maxRedirects: 5,
        requester,
        resolver: vi.fn().mockResolvedValue([publicAddress]),
        signal: controller.signal
      })
    ).rejects.toMatchObject({ code: "IMPORT_REDIRECT_LIMIT" });
    expect(requester).toHaveBeenCalledTimes(6);
  });

  it("applies the overall abort deadline while a request is pending", async () => {
    const controller = new AbortController();
    const requester = vi.fn(
      () => new Promise<RemoteHttpResponse>(() => undefined)
    );
    const pending = fetchPublicResponse("https://example.com/README.md", {
      requester,
      resolver: vi.fn().mockResolvedValue([publicAddress]),
      signal: controller.signal
    });

    controller.abort();

    await expect(pending).rejects.toMatchObject({ code: "IMPORT_TIMEOUT", status: 504 });
  });

  it("aborts a chunked body immediately when its raw byte limit is exceeded", async () => {
    let yieldedChunks = 0;
    const abort = vi.fn();
    const body = (async function* chunks() {
      yieldedChunks += 1;
      yield new Uint8Array(4);
      yieldedChunks += 1;
      yield new Uint8Array(4);
      yieldedChunks += 1;
      yield new Uint8Array(4);
    })();
    const remoteResponse = {
      abort,
      body,
      headers: new Headers({ "content-type": "text/plain" }),
      status: 200
    } satisfies RemoteHttpResponse;

    await expect(
      readBoundedBody(remoteResponse, 6, new AbortController().signal)
    ).rejects.toMatchObject({ code: "IMPORT_TOO_LARGE", status: 413 });
    expect(abort).toHaveBeenCalledTimes(1);
    expect(yieldedChunks).toBe(2);
  });

  it("rejects compressed responses before reading an ambiguous decoded stream", async () => {
    let yielded = false;
    const abort = vi.fn();
    const remoteResponse = {
      abort,
      body: (async function* body() {
        yielded = true;
        yield new Uint8Array(4);
      })(),
      headers: new Headers({ "content-encoding": "gzip" }),
      status: 200
    } satisfies RemoteHttpResponse;

    await expect(
      readBoundedBody(remoteResponse, 10, new AbortController().signal)
    ).rejects.toMatchObject({ code: "IMPORT_UNSUPPORTED_ENCODING", status: 415 });
    expect(abort).toHaveBeenCalledTimes(1);
    expect(yielded).toBe(false);
  });
});
