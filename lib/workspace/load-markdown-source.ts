import { detectSourceType } from "@/lib/workspace/source-parser";

export type LoadedMarkdownSource = {
  markdown: string;
  label: string;
  resolvedUrl?: string;
};

export const maxImportedMarkdownCharacters = 2_000_000;

type Fetcher = typeof fetch;

const importApiPath = "/api/import";

async function readImportError(response: Response) {
  try {
    const payload = (await response.json()) as { error?: string };

    if (payload.error) {
      return payload.error;
    }
  } catch {
    // Fall through to the generic error below.
  }

  return "Failed to import the requested Markdown source.";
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
    throw new Error(await readImportError(response));
  }

  return (await response.json()) as LoadedMarkdownSource;
}
