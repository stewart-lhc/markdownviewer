import { normalizeRemoteDocumentContext } from "@/lib/markdown/remote-document-context";
import { createSharedDocument, maxSharedMarkdownCharacters } from "@/lib/share/share-store";
import {
  isShareError,
  shareError,
  shareStorageUnavailableError,
  type ShareError
} from "@/lib/server/share-errors";

type ShareRequestBody = {
  markdown?: unknown;
  sourceContext?: unknown;
  title?: unknown;
};

export type ShareHandlerDependencies = {
  createDocument?: typeof createSharedDocument;
};

export const maxShareRequestBodyBytes = 4 * 1024 * 1024;

function jsonResponse(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

function jsonError(error: ShareError) {
  return jsonResponse({ code: error.code, error: error.message }, error.status);
}

function invalidJsonError() {
  return shareError(
    "SHARE_INVALID_JSON",
    "Share requests must include a JSON object body.",
    400
  );
}

function requestTooLargeError() {
  return shareError(
    "SHARE_REQUEST_TOO_LARGE",
    "The share request body is too large.",
    413
  );
}

async function readBoundedRequestText(request: Request) {
  const declaredLength = request.headers.get("content-length")?.trim();

  if (
    declaredLength &&
    /^\d+$/.test(declaredLength) &&
    Number(declaredLength) > maxShareRequestBodyBytes
  ) {
    throw requestTooLargeError();
  }

  if (!request.body) {
    throw invalidJsonError();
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

    if (totalBytes > maxShareRequestBodyBytes) {
      await reader.cancel().catch(() => undefined);
      throw requestTooLargeError();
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

async function readShareBody(request: Request) {
  const mediaType = request.headers.get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();

  if (
    mediaType !== "application/json" &&
    !(mediaType?.startsWith("application/") && mediaType.endsWith("+json"))
  ) {
    throw shareError(
      "SHARE_UNSUPPORTED_REQUEST_MEDIA_TYPE",
      "Share requests must use application/json.",
      415
    );
  }

  let body: ShareRequestBody;

  try {
    body = JSON.parse(await readBoundedRequestText(request)) as ShareRequestBody;
  } catch (error) {
    if (isShareError(error)) {
      throw error;
    }

    throw invalidJsonError();
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalidJsonError();
  }

  if (typeof body.markdown !== "string" || !body.markdown.trim()) {
    throw shareError(
      "SHARE_CONTENT_REQUIRED",
      "Add Markdown content before creating a share link.",
      400
    );
  }

  if (body.markdown.trimEnd().length > maxSharedMarkdownCharacters) {
    throw shareError(
      "SHARE_CONTENT_TOO_LARGE",
      "This document is too large to share online. Export HTML or PDF instead.",
      413
    );
  }

  const hasSourceContext = Object.prototype.hasOwnProperty.call(body, "sourceContext");
  const sourceContext = hasSourceContext && body.sourceContext !== undefined
    ? normalizeRemoteDocumentContext(body.sourceContext)
    : undefined;

  if (hasSourceContext && body.sourceContext !== undefined && !sourceContext) {
    throw shareError(
      "SHARE_SOURCE_CONTEXT_INVALID",
      "Provide a valid remote document source context.",
      400
    );
  }

  return {
    markdown: body.markdown,
    title: typeof body.title === "string" ? body.title : undefined,
    ...(sourceContext ? { sourceContext } : {})
  };
}

export function createSharePostHandler(
  dependencies: ShareHandlerDependencies = {}
) {
  const createDocument = dependencies.createDocument ?? createSharedDocument;

  return async function sharePost(request: Request) {
    let body: Awaited<ReturnType<typeof readShareBody>>;

    try {
      body = await readShareBody(request);
    } catch (error) {
      return jsonError(
        isShareError(error) ? error : invalidJsonError()
      );
    }

    try {
      const document = await createDocument(body.markdown, body.title, body.sourceContext);

      return jsonResponse({ id: document.id, title: document.title }, 200);
    } catch (error) {
      return jsonError(
        isShareError(error) ? error : shareStorageUnavailableError()
      );
    }
  };
}
