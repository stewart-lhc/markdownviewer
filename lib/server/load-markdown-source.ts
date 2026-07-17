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
  githubReadmeCache,
  type GitHubReadmeCache
} from "@/lib/server/github-readme-cache";
import {
  detectSourceType,
  isAllowedRemoteUrl,
  normalizeSourceInput
} from "@/lib/workspace/source-parser";
import {
  maxImportedMarkdownCharacters,
  type LoadedMarkdownSource
} from "@/lib/workspace/load-markdown-source";
import { createRemoteDocumentContext } from "@/lib/markdown/remote-document-context";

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
  githubCache?: GitHubReadmeCache;
  githubRequestTimeoutMs?: number;
  secureFetch?: Omit<SecureRemoteFetchOptions, "acceptedStatuses" | "signal">;
  timeoutMs?: number;
};

export const maxImportedMarkdownBytes = maxImportedMarkdownCharacters * 4;
export const maxGistResponseBytes = maxImportedMarkdownBytes + 500_000;
export const maxGitHubApiResponseBytes = 2_000_000;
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
      optionsOrFetcher.githubCache ||
      optionsOrFetcher.githubRequestTimeoutMs !== undefined ||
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
  signal: AbortSignal,
  acceptedStatuses?: readonly number[]
) {
  const secureOptions = {
    ...options.secureFetch,
    acceptedStatuses,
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

const githubApiAcceptedStatuses = [403, 404, 429] as const;
export const maxConcurrentGitHubRepositories = 8;
const supportedGitHubReadmeExtensions = new Set([
  "md",
  "markdown",
  "mdown",
  "mkdn",
  "mkd",
  "mdwn",
  "mdtxt",
  "mdtext",
  "mdx",
  "txt",
  "text"
]);

function githubRepositoryCacheKey(owner: string, repo: string) {
  return `${owner.toLowerCase()}/${repo.toLowerCase()}`;
}

function assertSupportedGitHubReadme(name: unknown, path: unknown) {
  if (typeof name !== "string" || !name || typeof path !== "string" || !path) {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable README response.",
      502
    );
  }

  const pathName = path.split("/").filter(Boolean).at(-1);

  if (!pathName || pathName.toLowerCase() !== name.toLowerCase()) {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable README response.",
      502
    );
  }

  const lowerName = name.toLowerCase();

  if (lowerName === "readme") {
    return;
  }

  const extension = lowerName.match(/^readme(?:\..+)*\.([a-z0-9]+)$/)?.[1];

  if (!extension || !supportedGitHubReadmeExtensions.has(extension)) {
    throw importError(
      "IMPORT_GITHUB_README_UNSUPPORTED",
      "The repository README format is not supported as Markdown or plain text.",
      415
    );
  }
}

function parseGitHubRepositoryMetadata(text: string, owner: string, repo: string) {
  const metadata = parseGitHubJson<{
    default_branch?: unknown;
    full_name?: unknown;
    id?: unknown;
    pushed_at?: unknown;
    size?: unknown;
  }>(text);
  const validPushedAt = metadata.pushed_at === null || (
    typeof metadata.pushed_at === "string" &&
    metadata.pushed_at.length > 0 &&
    !Number.isNaN(Date.parse(metadata.pushed_at))
  );

  if (
    typeof metadata.id !== "number" ||
    !Number.isSafeInteger(metadata.id) ||
    metadata.id <= 0 ||
    typeof metadata.full_name !== "string" ||
    metadata.full_name.toLowerCase() !== `${owner}/${repo}`.toLowerCase() ||
    typeof metadata.size !== "number" ||
    !Number.isSafeInteger(metadata.size) ||
    metadata.size < 0 ||
    typeof metadata.default_branch !== "string" ||
    metadata.default_branch.length === 0 ||
    !validPushedAt
  ) {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable repository response.",
      502
    );
  }

  return {
    pushedAt: metadata.pushed_at as string | null,
    size: metadata.size
  };
}

function githubRateLimitIsProven(result: FetchResult) {
  const headers = result.response.headers;

  return (
    result.response.status === 429 ||
    headers.get("x-ratelimit-remaining")?.trim() === "0" ||
    Boolean(headers.get("retry-after")?.trim())
  );
}

function abortAndThrowGitHubStatus(result: FetchResult) {
  const rateLimited = githubRateLimitIsProven(result);
  result.response.abort();

  if (rateLimited) {
    throw importError(
      "IMPORT_GITHUB_RATE_LIMITED",
      "GitHub's anonymous API limit was reached. Try again later.",
      429
    );
  }

  throw importError(
    "IMPORT_UPSTREAM_RESPONSE",
    "GitHub could not complete the README request.",
    502
  );
}

function parseGitHubJson<T>(text: string): T {
  try {
    const payload = JSON.parse(text) as T;

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("Invalid object");
    }

    return payload;
  } catch {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable README response.",
      502
    );
  }
}

function validatedGitHubDownloadUrl(value: unknown, owner: string, repo: string) {
  if (typeof value !== "string") {
    return undefined;
  }

  try {
    const url = new URL(value);

    const pathParts = url.pathname.split("/").filter(Boolean);
    let downloadOwner = "";
    let downloadRepo = "";

    try {
      downloadOwner = decodeURIComponent(pathParts[0] ?? "");
      downloadRepo = decodeURIComponent(pathParts[1] ?? "");
    } catch {
      return undefined;
    }

    if (
      url.protocol !== "https:" ||
      url.hostname.toLowerCase() !== "raw.githubusercontent.com" ||
      url.username ||
      url.password ||
      pathParts.length < 4 ||
      downloadOwner.toLowerCase() !== owner.toLowerCase() ||
      downloadRepo.toLowerCase() !== repo.toLowerCase() ||
      !isAllowedRemoteUrl(url.href)
    ) {
      return undefined;
    }

    return url.href;
  } catch {
    return undefined;
  }
}

function assertMarkdownSize(markdown: string, byteLength: number) {
  if (
    markdown.length > maxImportedMarkdownCharacters ||
    byteLength > maxImportedMarkdownBytes
  ) {
    throw importError(
      "IMPORT_TOO_LARGE",
      "The requested Markdown file is too large to import.",
      413
    );
  }
}

function decodeGitHubBase64(content: string) {
  const compact = content.replace(/[\t\n\r ]/g, "");
  const base64Pattern = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  if (!compact || !base64Pattern.test(compact)) {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable README response.",
      502
    );
  }

  const bytes = Buffer.from(compact, "base64");

  if (bytes.toString("base64") !== compact) {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable README response.",
      502
    );
  }

  if (bytes.byteLength > maxImportedMarkdownBytes) {
    throw importError(
      "IMPORT_TOO_LARGE",
      "The requested Markdown file is too large to import.",
      413
    );
  }

  let markdown: string;

  try {
    markdown = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw importError(
      "IMPORT_GITHUB_RESPONSE_INVALID",
      "GitHub returned an unreadable README response.",
      502
    );
  }

  assertMarkdownSize(markdown, bytes.byteLength);
  assertNotHtml(markdown);
  return markdown;
}

const githubReadmeInFlight = new WeakMap<
  GitHubReadmeCache,
  Map<string, Promise<LoadedMarkdownSource>>
>();

function waitForGitHubReadme(
  promise: Promise<LoadedMarkdownSource>,
  signal: AbortSignal
) {
  if (signal.aborted) {
    return Promise.reject(
      importError("IMPORT_TIMEOUT", "The requested Markdown source timed out.", 504)
    );
  }

  return new Promise<LoadedMarkdownSource>((resolve, reject) => {
    const onAbort = () => reject(
      importError("IMPORT_TIMEOUT", "The requested Markdown source timed out.", 504)
    );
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

async function loadGitHubRepositoryReadme(
  owner: string,
  repo: string,
  options: LoadMarkdownSourceOptions,
  signal: AbortSignal
): Promise<LoadedMarkdownSource> {
  const cache = options.githubCache ?? githubReadmeCache;
  const cacheKey = githubRepositoryCacheKey(owner, repo);
  const cached = cache.get(cacheKey);

  if (cached?.kind === "success") {
    return {
      label: "GitHub repository README",
      markdown: cached.markdown,
      ...(cached.resolvedUrl ? { resolvedUrl: cached.resolvedUrl } : {}),
      ...(cached.sourceContext ? { sourceContext: cached.sourceContext } : {})
    };
  }

  if (cached?.kind === "failure") {
    throw importError(cached.code, cached.message, cached.status);
  }

  let inFlight = githubReadmeInFlight.get(cache);

  if (!inFlight) {
    inFlight = new Map();
    githubReadmeInFlight.set(cache, inFlight);
  }

  const pending = inFlight.get(cacheKey);

  if (pending) {
    return waitForGitHubReadme(pending, signal);
  }

  if (inFlight.size >= maxConcurrentGitHubRepositories) {
    throw importError(
      "IMPORT_GITHUB_BUSY",
      "GitHub README imports are temporarily busy. Try again shortly.",
      503
    );
  }

  const sharedTimeout = timeoutController(
    options.githubRequestTimeoutMs ?? remoteImportTimeoutMs
  );
  const request = fetchGitHubRepositoryReadme(
    owner,
    repo,
    options,
    sharedTimeout.signal,
    cache,
    cacheKey
  ).finally(() => {
    sharedTimeout.clear();
    inFlight?.delete(cacheKey);
  });
  inFlight.set(cacheKey, request);
  return waitForGitHubReadme(request, signal);
}

async function fetchGitHubRepositoryReadme(
  owner: string,
  repo: string,
  options: LoadMarkdownSourceOptions,
  signal: AbortSignal,
  cache: GitHubReadmeCache,
  cacheKey: string
): Promise<LoadedMarkdownSource> {
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const readmeResult = await fetchRemote(
    `${apiBase}/readme`,
    options,
    signal,
    githubApiAcceptedStatuses
  );

  if (readmeResult.response.status === 404) {
    readmeResult.response.abort();
    const repositoryResult = await fetchRemote(
      apiBase,
      options,
      signal,
      githubApiAcceptedStatuses
    );

    if (repositoryResult.response.status === 404) {
      repositoryResult.response.abort();
      const error = importError(
        "IMPORT_GITHUB_REPO_UNAVAILABLE",
        "The GitHub repository was not found or is private.",
        404
      );
      cache.setFailure(cacheKey, error);
      throw error;
    }

    if (repositoryResult.response.status !== 200) {
      abortAndThrowGitHubStatus(repositoryResult);
    }

    const repositoryText = await readTextResponse(
      repositoryResult,
      signal,
      true,
      maxGitHubApiResponseBytes
    );
    const repository = parseGitHubRepositoryMetadata(
      repositoryText,
      owner,
      repo
    );
    const empty = repository.size === 0 && repository.pushedAt === null;
    const error = empty
      ? importError(
          "IMPORT_GITHUB_REPO_EMPTY",
          "The GitHub repository is empty and has no README yet.",
          404
        )
      : importError(
          "IMPORT_GITHUB_README_MISSING",
          "The GitHub repository does not have a recognized README file.",
          404
        );
    cache.setFailure(cacheKey, error);
    throw error;
  }

  if (readmeResult.response.status !== 200) {
    abortAndThrowGitHubStatus(readmeResult);
  }

  const readmeText = await readTextResponse(
    readmeResult,
    signal,
    true,
    maxGitHubApiResponseBytes
  );
  const payload = parseGitHubJson<{
    content?: unknown;
    download_url?: unknown;
    encoding?: unknown;
    name?: unknown;
    path?: unknown;
  }>(readmeText);
  try {
    assertSupportedGitHubReadme(payload.name, payload.path);
  } catch (error) {
    if (
      isImportError(error) &&
      error.code === "IMPORT_GITHUB_README_UNSUPPORTED"
    ) {
      cache.setFailure(cacheKey, error);
    }

    throw error;
  }
  const downloadUrl = validatedGitHubDownloadUrl(payload.download_url, owner, repo);
  const sourceContext = downloadUrl
    ? createRemoteDocumentContext(
        `https://github.com/${owner}/${repo}`,
        downloadUrl,
        { githubPath: payload.path as string }
      )
    : undefined;
  let markdown: string;

  if (payload.encoding === "base64" && typeof payload.content === "string" && payload.content.trim()) {
    markdown = decodeGitHubBase64(payload.content);
  } else {
    if (!downloadUrl) {
      throw importError(
        "IMPORT_GITHUB_RESPONSE_INVALID",
        "GitHub returned an unreadable README response.",
        502
      );
    }

    const rawResult = await fetchRemote(downloadUrl, options, signal);
    markdown = await readTextResponse(
      rawResult,
      signal,
      false,
      maxImportedMarkdownBytes,
      true
    );
    assertMarkdownSize(markdown, Buffer.byteLength(markdown, "utf8"));
    assertNotHtml(markdown);
  }

  cache.setSuccess(cacheKey, markdown, downloadUrl, sourceContext);

  return {
    label: "GitHub repository README",
    markdown,
    ...(downloadUrl ? { resolvedUrl: downloadUrl } : {}),
    ...(sourceContext ? { sourceContext } : {})
  };
}

async function readTextResponse(
  result: FetchResult,
  signal: AbortSignal,
  expectedJson = false,
  maxBytes = maxImportedMarkdownBytes,
  fatalGitHubUtf8 = false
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

  if (fatalGitHubUtf8) {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw importError(
        "IMPORT_GITHUB_RESPONSE_INVALID",
        "GitHub returned an unreadable README response.",
        502
      );
    }
  }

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
    if (type === "github" && normalized.githubRepository) {
      return await loadGitHubRepositoryReadme(
        normalized.githubRepository.owner,
        normalized.githubRepository.repo,
        options,
        timeout.signal
      );
    }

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
    const sourceContext = createRemoteDocumentContext(input, result.resolvedUrl);

    return {
      markdown,
      label: type === "github" ? "GitHub source" : "Remote source",
      resolvedUrl: result.resolvedUrl,
      ...(sourceContext ? { sourceContext } : {})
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
