import { NextResponse } from "next/server";
import {
  importError,
  isImportError,
  normalizeImportError
} from "@/lib/server/import-errors";
import {
  consumeImportRateLimit,
  importRateLimitExceededError,
  importRateLimitHeaders,
  type ImportRateLimitResult
} from "@/lib/server/import-rate-limit";
import { loadMarkdownSource } from "@/lib/server/load-markdown-source";
import { detectSourceType } from "@/lib/workspace/source-parser";

export const runtime = "nodejs";

type ImportRequestBody = {
  source?: unknown;
};

type ImportRouteDependencies = {
  consumeRateLimit?: typeof consumeImportRateLimit;
  loadSource?: typeof loadMarkdownSource;
};

export const maxImportRequestBodyBytes = 16_384;
export const maxImportSourceBytes = 4_096;

function jsonError(
  error: ReturnType<typeof normalizeImportError>,
  rateLimit?: ImportRateLimitResult
) {
  return NextResponse.json(
    { code: error.code, error: error.message },
    {
      status: error.status,
      headers: rateLimit ? importRateLimitHeaders(rateLimit) : undefined
    }
  );
}

async function readBoundedRequestText(request: Request) {
  const declaredLength = request.headers.get("content-length");

  if (
    declaredLength &&
    /^\d+$/.test(declaredLength.trim()) &&
    Number.parseInt(declaredLength, 10) > maxImportRequestBodyBytes
  ) {
    throw importError(
      "IMPORT_REQUEST_TOO_LARGE",
      "The import request body is too large.",
      413
    );
  }

  if (!request.body) {
    throw importError(
      "IMPORT_INVALID_JSON",
      "Import requests must include a JSON body.",
      400
    );
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    totalBytes += value.byteLength;

    if (totalBytes > maxImportRequestBodyBytes) {
      await reader.cancel().catch(() => undefined);
      throw importError(
        "IMPORT_REQUEST_TOO_LARGE",
        "The import request body is too large.",
        413
      );
    }

    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(bytes);
}

async function readImportBody(request: Request) {
  const mediaType = request.headers.get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();

  if (mediaType !== "application/json" && !mediaType?.endsWith("+json")) {
    throw importError(
      "IMPORT_UNSUPPORTED_REQUEST_MEDIA_TYPE",
      "Import requests must use application/json.",
      415
    );
  }

  let body: ImportRequestBody;

  try {
    body = JSON.parse(await readBoundedRequestText(request)) as ImportRequestBody;
  } catch (error) {
    if (isImportError(error)) {
      throw error;
    }

    throw importError(
      "IMPORT_INVALID_JSON",
      "Import requests must include a JSON body.",
      400
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw importError(
      "IMPORT_SOURCE_REQUIRED",
      "Provide a Markdown URL, GitHub URL, or Gist URL.",
      400
    );
  }

  if (typeof body.source !== "string" || body.source.trim().length === 0) {
    throw importError(
      "IMPORT_SOURCE_REQUIRED",
      "Provide a Markdown URL, GitHub URL, or Gist URL.",
      400
    );
  }

  if (new TextEncoder().encode(body.source).byteLength > maxImportSourceBytes) {
    throw importError(
      "IMPORT_REQUEST_TOO_LARGE",
      "The import request body is too large.",
      413
    );
  }

  if (detectSourceType(body.source) === "markdown") {
    throw importError(
      "IMPORT_SOURCE_REQUIRED",
      "Provide a Markdown URL, GitHub URL, or Gist URL.",
      400
    );
  }

  return body.source;
}

export function createImportPostHandler(dependencies: ImportRouteDependencies = {}) {
  const consumeRateLimit = dependencies.consumeRateLimit ?? consumeImportRateLimit;
  const loadSource = dependencies.loadSource ?? loadMarkdownSource;

  return async function importPost(request: Request) {
    let rateLimit: ImportRateLimitResult;

    try {
      rateLimit = await consumeRateLimit(request.headers);
    } catch (error) {
      return jsonError(normalizeImportError(error));
    }

    if (!rateLimit.allowed) {
      return jsonError(importRateLimitExceededError(), rateLimit);
    }

    try {
      const source = await readImportBody(request);
      const loaded = await loadSource(source);

      return NextResponse.json({
        markdown: loaded.markdown,
        label: loaded.label,
        ...(loaded.resolvedUrl ? { resolvedUrl: loaded.resolvedUrl } : {}),
        ...(loaded.sourceContext ? { sourceContext: loaded.sourceContext } : {})
      }, {
        headers: importRateLimitHeaders(rateLimit)
      });
    } catch (error) {
      return jsonError(normalizeImportError(error), rateLimit);
    }
  };
}

export const POST = createImportPostHandler();
