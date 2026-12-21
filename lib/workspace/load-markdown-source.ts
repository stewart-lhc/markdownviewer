import { detectSourceType } from "@/lib/workspace/source-parser";
import {
  normalizeRemoteDocumentContext,
  type RemoteDocumentContext
} from "@/lib/markdown/remote-document-context";

export type LoadedMarkdownSource = {
  markdown: string;
  label: string;
  resolvedUrl?: string;
  sourceContext?: RemoteDocumentContext;
};

export const maxImportedMarkdownCharacters = 2_000_000;

type Fetcher = typeof fetch;

const importApiPath = "/api/import";

export class ImportClientError extends Error {
  readonly code?: string;
  readonly status: number;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ImportClientError";
    this.code = code;
    this.status = status;
  }
}

async function readImportError(response: Response) {
  try {
    const payload = (await response.json()) as { code?: unknown; error?: unknown };

    if (typeof payload.error === "string" && payload.error) {
      return new ImportClientError(
        payload.error,
        response.status,
        typeof payload.code === "string" ? payload.code : undefined
      );
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new ImportClientError(
    "Failed to import the requested Markdown source.",
    response.status
  );
}

export async function loadMarkdownSourceViaApi(
  input: string,
  fetcher: Fetcher = fetch
): Promise<LoadedMarkdownSource> {
  if (detectSourceType(input) === "markdown") {
    return {
      label: "Pasted Markdown",
      markdown: input
    };
  }

  const response = await fetcher(importApiPath, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({ source: input })
  });

  if (!response.ok) {
    throw await readImportError(response);
  }

  const payload = await response.json() as unknown;

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ImportClientError(
      "Failed to import the requested Markdown source.",
      response.status
    );
  }

  const value = payload as Record<string, unknown>;

  if (
    typeof value.markdown !== "string" ||
    typeof value.label !== "string" ||
    (value.resolvedUrl !== undefined && typeof value.resolvedUrl !== "string")
  ) {
    throw new ImportClientError(
      "Failed to import the requested Markdown source.",
      response.status
    );
  }

  const sourceContext = normalizeRemoteDocumentContext(value.sourceContext);

  return {
    markdown: value.markdown,
    label: value.label,
    ...(value.resolvedUrl ? { resolvedUrl: value.resolvedUrl } : {}),
    ...(sourceContext ? { sourceContext } : {})
  };
}
