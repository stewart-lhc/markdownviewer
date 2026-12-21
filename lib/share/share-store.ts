import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import {
  normalizeRemoteDocumentContext,
  type RemoteDocumentContext
} from "@/lib/markdown/remote-document-context";
import { starterDocument } from "@/lib/workspace/default-document";
import { decodeMarkdownShare } from "@/lib/share/share-codec";
import {
  createStoredShareId,
  isStoredShareIdCandidate
} from "@/lib/share/share-id";
import {
  shareError,
  shareStorageUnavailableError
} from "@/lib/server/share-errors";

export type SharedDocumentSource = "stored" | "seeded" | "legacy-url";

export type SharedDocument = {
  createdAt: string;
  id: string;
  markdown: string;
  source: SharedDocumentSource;
  sourceContext?: RemoteDocumentContext;
  title: string;
};

type StoredSharedDocument = {
  createdAt: string;
  contentHash: string;
  id: string;
  markdown: string;
  sourceContext?: RemoteDocumentContext;
  title: string;
};

type StoredDocumentReadOutcome =
  | { kind: "found"; document: SharedDocument }
  | { kind: "not-found" }
  | { kind: "failed" };

export const maxSharedMarkdownCharacters = 500_000;

const maxStoredShareBytes = 4 * 1024 * 1024;
const shareBlobAccess = "public" as const;

const seededDocuments: Record<string, SharedDocument> = {
  "starter-doc": {
    createdAt: "2026-04-18T00:00:00.000Z",
    id: "starter-doc",
    title: "Markdown Feature Atlas",
    markdown: starterDocument,
    source: "seeded"
  },
  starter: {
    createdAt: "2026-04-18T00:00:00.000Z",
    id: "starter",
    title: "Markdown Feature Atlas",
    markdown: starterDocument,
    source: "seeded"
  }
};

function isVercelRuntime() {
  return Boolean(process.env.VERCEL);
}

function hasBlobStorageCredentials() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function getShareBlobPath(id: string) {
  return `shares/${id}.json`;
}

function getLocalShareDirectory() {
  return (
    process.env.MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY ||
    path.join(process.cwd(), ".data", "shares")
  );
}

function getLocalSharePath(id: string) {
  return path.join(getLocalShareDirectory(), `${id}.json`);
}

function deriveShareTitle(markdown: string, requestedTitle?: string) {
  if (requestedTitle?.trim()) {
    return requestedTitle.trim().slice(0, 120);
  }

  const titleMatch = markdown.match(/^#\s+(.+)$/m);

  return titleMatch?.[1]?.trim().slice(0, 120) || "Shared Markdown";
}

function toStoredDocument(document: SharedDocument): StoredSharedDocument {
  const sourceContext = normalizeRemoteDocumentContext(document.sourceContext);

  return {
    createdAt: document.createdAt,
    contentHash: createHash("sha256").update(document.markdown).digest("hex"),
    id: document.id,
    markdown: document.markdown,
    ...(sourceContext ? { sourceContext } : {}),
    title: document.title
  };
}

function fromStoredDocument(document: StoredSharedDocument): SharedDocument {
  const sourceContext = normalizeRemoteDocumentContext(document.sourceContext);

  return {
    createdAt: document.createdAt,
    id: document.id,
    markdown: document.markdown,
    source: "stored",
    ...(sourceContext ? { sourceContext } : {}),
    title: document.title
  };
}

function isCanonicalCreatedAt(value: string) {
  if (value.length !== 24) {
    return false;
  }

  try {
    return new Date(value).toISOString() === value;
  } catch {
    return false;
  }
}

function parseStoredDocument(value: string, expectedId: string) {
  let parsed: Partial<StoredSharedDocument>;

  try {
    parsed = JSON.parse(value) as Partial<StoredSharedDocument>;
  } catch {
    return null;
  }

  if (
    parsed.id !== expectedId ||
    !isStoredShareIdCandidate(parsed.id) ||
    typeof parsed.title !== "string" ||
    !parsed.title.trim() ||
    parsed.title.length > 120 ||
    typeof parsed.markdown !== "string" ||
    !parsed.markdown.trim() ||
    parsed.markdown.length > maxSharedMarkdownCharacters ||
    typeof parsed.createdAt !== "string" ||
    !isCanonicalCreatedAt(parsed.createdAt) ||
    typeof parsed.contentHash !== "string" ||
    !/^[0-9a-f]{64}$/.test(parsed.contentHash) ||
    parsed.contentHash !==
      createHash("sha256").update(parsed.markdown).digest("hex")
  ) {
    return null;
  }

  const hasSourceContext = Object.prototype.hasOwnProperty.call(parsed, "sourceContext");
  const sourceContext = hasSourceContext && parsed.sourceContext !== undefined
    ? normalizeRemoteDocumentContext(parsed.sourceContext)
    : undefined;

  if (hasSourceContext && parsed.sourceContext !== undefined && !sourceContext) {
    return null;
  }

  return fromStoredDocument({
    createdAt: parsed.createdAt,
    contentHash: parsed.contentHash,
    id: parsed.id,
    markdown: parsed.markdown,
    ...(sourceContext ? { sourceContext } : {}),
    title: parsed.title
  });
}

async function readWebStreamWithinLimit(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > maxStoredShareBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock?.();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

async function readLocalFileWithinLimit(filePath: string) {
  const file = await stat(filePath);

  if (!file.isFile() || file.size > maxStoredShareBytes) {
    return null;
  }

  const stream = createReadStream(filePath, { highWaterMark: 64 * 1024 });
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const value of stream) {
    const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
    totalBytes += chunk.byteLength;

    if (totalBytes > maxStoredShareBytes) {
      stream.destroy();
      return null;
    }

    chunks.push(chunk);
  }

  return new TextDecoder("utf-8", { fatal: true }).decode(
    Buffer.concat(chunks, totalBytes)
  );
}

async function saveWithBlob(document: SharedDocument) {
  await put(getShareBlobPath(document.id), JSON.stringify(toStoredDocument(document)), {
    access: shareBlobAccess,
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: "application/json",
  });
}

async function cancelBlobStream(stream: ReadableStream<Uint8Array> | null) {
  if (!stream) {
    return;
  }

  await stream.cancel().catch(() => undefined);
}

async function readWithBlob(id: string): Promise<StoredDocumentReadOutcome> {
  const blobPath = getShareBlobPath(id);
  const result = await get(blobPath, { access: shareBlobAccess });

  if (!result) {
    return { kind: "not-found" };
  }

  if (
    result.statusCode !== 200 ||
    result.blob.pathname !== blobPath ||
    result.blob.size > maxStoredShareBytes
  ) {
    await cancelBlobStream(result.stream);
    return { kind: "failed" };
  }

  const text = await readWebStreamWithinLimit(result.stream);

  if (text === null) {
    return { kind: "failed" };
  }

  const document = parseStoredDocument(text, id);
  return document
    ? { kind: "found", document }
    : { kind: "failed" };
}

async function saveWithLocalFile(document: SharedDocument) {
  await mkdir(getLocalShareDirectory(), { recursive: true });
  await writeFile(
    getLocalSharePath(document.id),
    JSON.stringify(toStoredDocument(document)),
    { encoding: "utf8", flag: "wx" }
  );
}

function isFileNotFound(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

async function readWithLocalFile(id: string): Promise<StoredDocumentReadOutcome> {
  try {
    const text = await readLocalFileWithinLimit(getLocalSharePath(id));

    if (text === null) {
      return { kind: "failed" };
    }

    const document = parseStoredDocument(text, id);
    return document
      ? { kind: "found", document }
      : { kind: "failed" };
  } catch (error) {
    return isFileNotFound(error)
      ? { kind: "not-found" }
      : { kind: "failed" };
  }
}

async function saveStoredDocument(document: SharedDocument) {
  if (hasBlobStorageCredentials()) {
    await saveWithBlob(document);
    return;
  }

  if (isVercelRuntime()) {
    throw new Error("Share storage is not configured. Connect Vercel Blob with BLOB_STORE_ID/OIDC or expose BLOB_READ_WRITE_TOKEN.");
  }

  await saveWithLocalFile(document);
}

async function readStoredDocument(id: string): Promise<StoredDocumentReadOutcome> {
  if (hasBlobStorageCredentials()) {
    try {
      return await readWithBlob(id);
    } catch {
      return { kind: "failed" };
    }
  }

  if (isVercelRuntime()) {
    return { kind: "failed" };
  }

  return readWithLocalFile(id);
}

function getLegacyUrlDocument(id: string): SharedDocument | null {
  const decoded = decodeMarkdownShare(id);

  if (!decoded) {
    return null;
  }

  return {
    createdAt: "2026-06-01T00:00:00.000Z",
    id,
    markdown: decoded,
    source: "legacy-url" as const,
    title: deriveShareTitle(decoded)
  };
}

export async function getSharedDocument(id: string) {
  const seededDocument = seededDocuments[id];

  if (seededDocument) {
    return seededDocument;
  }

  if (isStoredShareIdCandidate(id)) {
    const outcome = await readStoredDocument(id);

    if (outcome.kind === "found") {
      return outcome.document;
    }

    if (outcome.kind === "failed") {
      return null;
    }
  }

  return getLegacyUrlDocument(id);
}

export async function createSharedDocument(
  markdown: string,
  title?: string,
  sourceContext?: RemoteDocumentContext
) {
  const normalizedMarkdown = markdown.trimEnd();

  if (!normalizedMarkdown.trim()) {
    throw shareError(
      "SHARE_CONTENT_REQUIRED",
      "Add Markdown content before creating a share link.",
      400
    );
  }

  if (normalizedMarkdown.length > maxSharedMarkdownCharacters) {
    throw shareError(
      "SHARE_CONTENT_TOO_LARGE",
      "This document is too large to share online. Export HTML or PDF instead.",
      413
    );
  }

  const normalizedSourceContext = sourceContext !== undefined
    ? normalizeRemoteDocumentContext(sourceContext)
    : undefined;

  if (sourceContext !== undefined && !normalizedSourceContext) {
    throw shareError(
      "SHARE_SOURCE_CONTEXT_INVALID",
      "Provide a valid remote document source context.",
      400
    );
  }

  const documentTitle = deriveShareTitle(normalizedMarkdown, title);
  const document: SharedDocument = {
    createdAt: new Date().toISOString(),
    id: createStoredShareId(documentTitle),
    markdown: normalizedMarkdown,
    source: "stored",
    ...(normalizedSourceContext ? { sourceContext: normalizedSourceContext } : {}),
    title: documentTitle
  };

  try {
    await saveStoredDocument(document);
    return document;
  } catch {
    throw shareStorageUnavailableError();
  }
}
