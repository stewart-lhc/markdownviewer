import {
  fetchPublicResponse,
  readBoundedBody,
  type RemoteHttpResponse,
  type SecureRemoteFetchOptions
} from "@/lib/server/secure-remote-fetch";
import {
  importError,
  isImportError
} from "@/lib/server/import-errors";
import {
  detectSourceType,
  isAllowedRemoteUrl,
  normalizeSourceInput
} from "@/lib/workspace/source-parser";
import {
  maxImportedMarkdownCharacters,
  type LoadedMarkdownSource
} from "@/lib/workspace/load-markdown-source";

export { maxImportedMarkdownCharacters } from "@/lib/workspace/load-markdown-source";

type Fetcher = typeof fetch;

type FetchResult = {
  response: RemoteHttpResponse;
  resolvedUrl: string;
};

export type LoadMarkdownSourceOptions = {
  fetchResponse?: (
    url: string,
    options: SecureRemoteFetchOptions
  ) => Promise<FetchResult>;
  secureFetch?: Omit<SecureRemoteFetchOptions, "signal">;
  timeoutMs?: number;
};

export const maxImportedMarkdownBytes = maxImportedMarkdownCharacters * 4;
export const maxGistResponseBytes = maxImportedMarkdownBytes + 500_000;
export const remoteImportTimeoutMs = 10_000;

const markdownMediaTypes = new Set([
  "application/markdown",
  "application/x-markdown",
  "text/markdown",
  "text/mdx",
  "text/plain",
  "text/x-markdown"
]);

function isMarkdownLikeFile(filename: string) {
  return /\.(md|markdown|mdx|txt)$/i.test(filename);
}

function isTrustedMarkdownDownload(url: string) {
  const parsed = new URL(url);
  return parsed.hostname.toLowerCase() === "raw.githubusercontent.com";
}

function assertSupportedMediaType(headers: Headers, url: string, expectedJson = false) {
  const mediaType = headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();

  if (expectedJson) {
    if (mediaType === "application/json" || mediaType?.endsWith("+json")) {
      return;
    }

    throw importError(
      "IMPORT_UNSUPPORTED_MEDIA_TYPE",
      "The requested source did not use a supported Markdown content type.",
      415
    );
  }

  if (
    (mediaType && markdownMediaTypes.has(mediaType)) ||
    (mediaType === "application/octet-stream" && isTrustedMarkdownDownload(url))
  ) {
    return;
  }

  throw importError(
    "IMPORT_UNSUPPORTED_MEDIA_TYPE",
    "The requested source did not use a supported Markdown content type.",
    415
  );
}

function assertNotHtml(markdown: string) {
  const prefix = markdown.replace(/^\uFEFF?\s*/, "").slice(0, 256).toLowerCase();

  if (prefix.startsWith("<!doctype html") || /^<html(?:\s|>)/.test(prefix)) {
    throw importError(
      "IMPORT_HTML_REJECTED",
      "The requested source did not use a supported Markdown content type.",
      415
    );
  }
}

function timeoutController(timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  return {
    clear: () => clearTimeout(timer),
    signal: controller.signal
  };
}

function bodyFromText(text: string) {
  return (async function* chunks() {
    yield Buffer.from(text);
  })();
}

async function legacyFetchResponse(
  url: string,
  fetcher: Fetcher,
  signal: AbortSignal
): Promise<FetchResult> {
  if (!isAllowedRemoteUrl(url)) {
    throw importError(
      "IMPORT_URL_BLOCKED",
      "Only public HTTP(S) Markdown URLs can be imported.",
      403
    );
  }

  let response: Response;

  try {
    response = await fetcher(url);
  } catch {
    throw importError(
      signal.aborted ? "IMPORT_TIMEOUT" : "IMPORT_FETCH_FAILED",
      signal.aborted
        ? "The requested Markdown source timed out."
        : "Failed to fetch the requested Markdown source.",
      signal.aborted ? 504 : 502
    );
  }

  const responseLike = response as Response & {
    json?: () => Promise<unknown>;
    text?: () => Promise<string>;
  };
  let text: string;

  if (typeof responseLike.text === "function") {
    text = await responseLike.text();
  } else if (typeof responseLike.json === "function") {
    text = JSON.stringify(await responseLike.json());
  } else {
    text = "";
  }

  const status = response.status || (response.ok ? 200 : 502);

  return {
    resolvedUrl: url,
    response: {
      abort: () => undefined,
      body: bodyFromText(text),
      headers: response.headers instanceof Headers ? response.headers : new Headers(),
      status
    }
  };
}

function resolveOptions(optionsOrFetcher: LoadMarkdownSourceOptions | Fetcher | undefined) {
  if (typeof optionsOrFetcher === "function") {
    if (process.env.NODE_ENV !== "test") {
      throw importError(
        "IMPORT_FETCH_FAILED",
        "Failed to fetch the requested Markdown source.",
        502
      );
    }

    return {
      fetchResponse: (url: string, options: SecureRemoteFetchOptions) =>
        legacyFetchResponse(url, optionsOrFetcher, options.signal)
    } satisfies LoadMarkdownSourceOptions;
  }

  if (
    optionsOrFetcher &&
    process.env.NODE_ENV !== "test" &&
    (
      optionsOrFetcher.fetchResponse ||
      optionsOrFetcher.secureFetch ||
      optionsOrFetcher.timeoutMs !== undefined
    )
  ) {
    throw importError(
      "IMPORT_FETCH_FAILED",
      "Failed to fetch the requested Markdown source.",
      502
    );
  }

  return optionsOrFetcher ?? {};
}

async function fetchRemote(
  url: string,
  options: LoadMarkdownSourceOptions,
  signal: AbortSignal
) {
  const secureOptions = {
    ...options.secureFetch,
    signal
  };

  if (options.fetchResponse) {
    if (process.env.NODE_ENV !== "test") {
      throw importError(
        "IMPORT_FETCH_FAILED",
        "Failed to fetch the requested Markdown source.",
        502
      );
    }

    return options.fetchResponse(url, secureOptions);
  }

  return fetchPublicResponse(url, secureOptions);
}

async function readTextResponse(
  result: FetchResult,
  signal: AbortSignal,
  expectedJson = false,
  maxBytes = maxImportedMarkdownBytes
) {
  if (result.response.status < 200 || result.response.status >= 300) {
    result.response.abort();
    throw importError(
      "IMPORT_UPSTREAM_RESPONSE",
      "Failed to fetch the requested Markdown source.",
      502
    );
  }

  try {
    assertSupportedMediaType(result.response.headers, result.resolvedUrl, expectedJson);
  } catch (error) {
    result.response.abort();
    throw error;
  }
  const bytes = await readBoundedBody(
    result.response,
    maxBytes,
    signal
  );
  return bytes.toString("utf8");
}

export async function loadMarkdownSource(
  input: string,
  optionsOrFetcher?: LoadMarkdownSourceOptions | Fetcher
): Promise<LoadedMarkdownSource> {
  const normalized = normalizeSourceInput(input);
  const type = detectSourceType(input);

  if (type === "markdown") {
    return {
      markdown: input,
      label: "Pasted Markdown"
    };
  }

  const options = resolveOptions(optionsOrFetcher);
  const timeout = timeoutController(options.timeoutMs ?? remoteImportTimeoutMs);

  try {
    if (type === "gist") {
      const gistId = normalized.gistId;

      if (!gistId) {
        throw importError(
          "IMPORT_GIST_INVALID",
          "Could not parse the Gist URL.",
          400
        );
      }

      const gistUrl = `https://api.github.com/gists/${gistId}`;
      const result = await fetchRemote(gistUrl, options, timeout.signal);
      const text = await readTextResponse(
        result,
        timeout.signal,
        true,
        maxGistResponseBytes
      );
      let payload: {
        files?: Record<string, { filename?: string; content?: string | null }>;
      };

      try {
        payload = JSON.parse(text) as typeof payload;
      } catch {
        throw importError(
          "IMPORT_GIST_INVALID",
          "The Gist response could not be read.",
          502
        );
      }

      const entries = Object.values(payload.files ?? {});
      const preferred =
        entries.find((entry) => entry.filename && isMarkdownLikeFile(entry.filename)) ??
        entries[0];

      if (!preferred?.content) {
        throw importError(
          "IMPORT_GIST_INVALID",
          "The Gist did not contain readable Markdown content.",
          502
        );
      }

      if (
        preferred.content.length > maxImportedMarkdownCharacters ||
        Buffer.byteLength(preferred.content, "utf8") > maxImportedMarkdownBytes
      ) {
        throw importError(
          "IMPORT_TOO_LARGE",
          "The requested Markdown file is too large to import.",
          413
        );
      }

      assertNotHtml(preferred.content);

      return {
        markdown: preferred.content,
        label: "Gist import"
      };
    }

    if (!normalized.resolvedUrl) {
      throw importError(
        "IMPORT_URL_BLOCKED",
        "Could not resolve the requested Markdown source.",
        400
      );
    }

    const result = await fetchRemote(normalized.resolvedUrl, options, timeout.signal);
    const markdown = await readTextResponse(result, timeout.signal);

    if (markdown.length > maxImportedMarkdownCharacters) {
      throw importError(
        "IMPORT_TOO_LARGE",
        "The requested Markdown file is too large to import.",
        413
      );
    }

    assertNotHtml(markdown);

    return {
      markdown,
      label: type === "github" ? "GitHub source" : "Remote source",
      resolvedUrl: result.resolvedUrl
    };
  } catch (error) {
    if (isImportError(error)) {
      throw error;
    }

    if (timeout.signal.aborted) {
      throw importError(
        "IMPORT_TIMEOUT",
        "The requested Markdown source timed out.",
        504
      );
    }

    throw importError(
      "IMPORT_FETCH_FAILED",
      "Failed to fetch the requested Markdown source.",
      502
    );
  } finally {
    timeout.clear();
  }
}
