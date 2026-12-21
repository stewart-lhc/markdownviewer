import { lookup as lookupDns } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import type { IncomingHttpHeaders } from "node:http";
import {
  importError,
  isImportError
} from "@/lib/server/import-errors";
import {
  getIpAddressFamily,
  isPublicIpAddress
} from "@/lib/workspace/public-address";
import { isAllowedRemoteUrl } from "@/lib/workspace/source-parser";

export type ResolvedAddress = {
  address: string;
  family: 4 | 6;
};

export type RemoteHttpResponse = {
  abort: () => void;
  body: AsyncIterable<string | Uint8Array>;
  headers: Headers;
  status: number;
};

export type AddressResolver = (
  hostname: string
) => Promise<readonly ResolvedAddress[]>;

export type PinnedRequester = (
  url: URL,
  target: ResolvedAddress,
  signal: AbortSignal
) => Promise<RemoteHttpResponse>;

export type SecureRemoteFetchOptions = {
  acceptedStatuses?: readonly number[];
  maxRedirects?: number;
  requester?: PinnedRequester;
  resolver?: AddressResolver;
  signal: AbortSignal;
};

export const defaultImportRedirectLimit = 5;
export const maxRemoteUrlCharacters = 4_096;

const redirectStatuses = new Set([301, 302, 303, 307, 308]);

function hostnameWithoutBrackets(hostname: string) {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

function timeoutError() {
  return importError(
    "IMPORT_TIMEOUT",
    "The requested Markdown source timed out.",
    504
  );
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) {
    throw timeoutError();
  }
}

async function abortable<T>(promise: Promise<T>, signal: AbortSignal) {
  throwIfAborted(signal);

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(timeoutError());
    signal.addEventListener("abort", onAbort, { once: true });

    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      }
    );
  });
}

function assertPublicRemoteUrl(value: string | URL) {
  const serialized = value instanceof URL ? value.href : value;

  if (serialized.length > maxRemoteUrlCharacters || !isAllowedRemoteUrl(serialized)) {
    throw importError(
      "IMPORT_URL_BLOCKED",
      "Only public HTTP(S) Markdown URLs can be imported.",
      403
    );
  }

  return new URL(serialized);
}

export async function defaultAddressResolver(hostname: string) {
  const addresses = await lookupDns(hostname, { all: true, verbatim: true });

  return addresses.flatMap((entry) => {
    const family = getIpAddressFamily(entry.address);
    return family === 4 || family === 6
      ? [{ address: entry.address, family }]
      : [];
  });
}

export async function resolvePublicAddress(
  url: URL,
  resolver: AddressResolver,
  signal: AbortSignal
) {
  const hostname = hostnameWithoutBrackets(url.hostname);
  const literalFamily = getIpAddressFamily(hostname);
  let addresses: readonly ResolvedAddress[];

  if (literalFamily === 4 || literalFamily === 6) {
    addresses = [{ address: hostname, family: literalFamily }];
  } else {
    try {
      addresses = await abortable(resolver(hostname), signal);
    } catch (error) {
      if (isImportError(error)) {
        throw error;
      }

      throw importError(
        "IMPORT_DNS_FAILED",
        "Failed to resolve the requested Markdown source.",
        502
      );
    }
  }

  if (addresses.length === 0) {
    throw importError(
      "IMPORT_DNS_FAILED",
      "Failed to resolve the requested Markdown source.",
      502
    );
  }

  if (
    addresses.some(
      ({ address, family }) =>
        getIpAddressFamily(address) !== family || !isPublicIpAddress(address)
    )
  ) {
    throw importError(
      "IMPORT_DNS_BLOCKED",
      "Only public HTTP(S) Markdown URLs can be imported.",
      403
    );
  }

  return addresses[0];
}

export function createPinnedLookup(target: ResolvedAddress) {
  return (
    _hostname: string,
    options: number | { all?: boolean },
    callback: (
      error: NodeJS.ErrnoException | null,
      address: string | ResolvedAddress[],
      family?: number
    ) => void
  ) => {
    if (typeof options === "object" && options.all) {
      callback(null, [target]);
      return;
    }

    callback(null, target.address, target.family);
  };
}

function headersFromIncoming(headers: IncomingHttpHeaders) {
  const normalized = new Headers();

  for (const [name, value] of Object.entries(headers)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        normalized.append(name, entry);
      }
    } else if (value !== undefined) {
      normalized.set(name, value);
    }
  }

  return normalized;
}

function normalizeConnectedAddress(address: string, family: 4 | 6) {
  const normalized = family === 4 && address.toLowerCase().startsWith("::ffff:")
    ? address.slice("::ffff:".length)
    : address;

  if (family === 4) {
    return normalized;
  }

  try {
    return new URL(`http://[${normalized}]/`).hostname.toLowerCase();
  } catch {
    return normalized.toLowerCase();
  }
}

export function isPinnedSocketAddress(
  connectedAddress: string | undefined,
  target: ResolvedAddress
) {
  return Boolean(
    connectedAddress &&
    normalizeConnectedAddress(connectedAddress, target.family) ===
      normalizeConnectedAddress(target.address, target.family)
  );
}

export const requestPinnedAddress: PinnedRequester = (url, target, signal) =>
  new Promise((resolve, reject) => {
    throwIfAborted(signal);

    const transport = url.protocol === "https:" ? https : http;
    const request = transport.request(
      url,
      {
        agent: false,
        headers: {
          accept: "text/markdown, text/plain;q=0.9, application/json;q=0.8",
          "accept-encoding": "identity",
          "user-agent": "Markdownviewer-Import/1.0"
        },
        lookup: createPinnedLookup(target) as never,
        signal
      },
      (response) => {
        const connectedAddress = response.socket.remoteAddress;

        if (!isPinnedSocketAddress(connectedAddress, target)) {
          response.destroy();
          request.destroy();
          reject(
            importError(
              "IMPORT_DNS_BLOCKED",
              "Only public HTTP(S) Markdown URLs can be imported.",
              403
            )
          );
          return;
        }

        resolve({
          abort: () => {
            response.destroy();
            request.destroy();
          },
          body: response,
          headers: headersFromIncoming(response.headers),
          status: response.statusCode ?? 502
        });
      }
    );

    request.once("error", (error) => {
      if (signal.aborted) {
        reject(timeoutError());
        return;
      }

      reject(error);
    });
    request.end();
  });

function redirectKey(url: URL) {
  const normalized = new URL(url);
  normalized.hash = "";
  return normalized.href;
}

export async function fetchPublicResponse(
  input: string,
  options: SecureRemoteFetchOptions
) {
  const resolver = options.resolver ?? defaultAddressResolver;
  const requester = options.requester ?? requestPinnedAddress;
  const maxRedirects = options.maxRedirects ?? defaultImportRedirectLimit;
  const acceptedStatuses = new Set(options.acceptedStatuses ?? []);
  const seen = new Set<string>();
  let current = assertPublicRemoteUrl(input);
  let redirects = 0;

  while (true) {
    throwIfAborted(options.signal);
    const key = redirectKey(current);

    if (seen.has(key)) {
      throw importError(
        "IMPORT_REDIRECT_LOOP",
        "The requested Markdown source redirected in a loop.",
        502
      );
    }

    seen.add(key);
    const target = await resolvePublicAddress(current, resolver, options.signal);
    let response: RemoteHttpResponse;

    try {
      response = await abortable(
        requester(current, target, options.signal),
        options.signal
      );
    } catch (error) {
      if (isImportError(error)) {
        throw error;
      }

      throw importError(
        "IMPORT_FETCH_FAILED",
        "Failed to fetch the requested Markdown source.",
        502
      );
    }

    if (redirectStatuses.has(response.status)) {
      const location = response.headers.get("location");
      response.abort();

      if (!location) {
        throw importError(
          "IMPORT_REDIRECT_INVALID",
          "The requested Markdown source returned an invalid redirect.",
          502
        );
      }

      if (redirects >= maxRedirects) {
        throw importError(
          "IMPORT_REDIRECT_LIMIT",
          "The requested Markdown source redirected too many times.",
          502
        );
      }

      try {
        current = assertPublicRemoteUrl(new URL(location, current));
      } catch (error) {
        if (isImportError(error)) {
          throw error;
        }

        throw importError(
          "IMPORT_REDIRECT_INVALID",
          "The requested Markdown source returned an invalid redirect.",
          502
        );
      }

      redirects += 1;
      continue;
    }

    if (
      (response.status < 200 || response.status >= 300) &&
      !acceptedStatuses.has(response.status)
    ) {
      response.abort();
      throw importError(
        "IMPORT_UPSTREAM_RESPONSE",
        "Failed to fetch the requested Markdown source.",
        502
      );
    }

    return { response, resolvedUrl: current.href };
  }
}

function contentLength(headers: Headers) {
  const rawValue = headers.get("content-length");

  if (!rawValue || !/^\d+$/.test(rawValue.trim())) {
    return null;
  }

  return Number.parseInt(rawValue, 10);
}

export async function readBoundedBody(
  response: RemoteHttpResponse,
  maxBytes: number,
  signal: AbortSignal
) {
  const declaredLength = contentLength(response.headers);

  if (declaredLength !== null && declaredLength > maxBytes) {
    response.abort();
    throw importError(
      "IMPORT_TOO_LARGE",
      "The requested Markdown file is too large to import.",
      413
    );
  }

  const contentEncoding = response.headers.get("content-encoding")?.trim().toLowerCase();

  if (contentEncoding && contentEncoding !== "identity") {
    response.abort();
    throw importError(
      "IMPORT_UNSUPPORTED_ENCODING",
      "The requested Markdown source used an unsupported content encoding.",
      415
    );
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  try {
    for await (const chunk of response.body) {
      throwIfAborted(signal);
      const buffer = typeof chunk === "string" ? Buffer.from(chunk) : Buffer.from(chunk);
      totalBytes += buffer.byteLength;

      if (totalBytes > maxBytes) {
        response.abort();
        throw importError(
          "IMPORT_TOO_LARGE",
          "The requested Markdown file is too large to import.",
          413
        );
      }

      chunks.push(buffer);
    }
  } catch (error) {
    if (isImportError(error)) {
      throw error;
    }

    if (signal.aborted) {
      throw timeoutError();
    }

    throw importError(
      "IMPORT_FETCH_FAILED",
      "Failed to fetch the requested Markdown source.",
      502
    );
  }

  return Buffer.concat(chunks, totalBytes);
}
