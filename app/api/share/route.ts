import { NextResponse } from "next/server";
import { normalizeRemoteDocumentContext } from "@/lib/markdown/remote-document-context";
import { createSharedDocument } from "@/lib/share/share-store";

export const runtime = "nodejs";

type ShareRequestBody = {
  markdown?: unknown;
  sourceContext?: unknown;
  title?: unknown;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: ShareRequestBody;

  try {
    body = (await request.json()) as ShareRequestBody;
  } catch {
    return jsonError("Share requests must include a JSON body.");
  }

  if (typeof body.markdown !== "string") {
    return jsonError("Provide Markdown content to share.");
  }

  const hasSourceContext = Object.prototype.hasOwnProperty.call(body, "sourceContext");
  const sourceContext = hasSourceContext
    ? normalizeRemoteDocumentContext(body.sourceContext)
    : undefined;

  if (hasSourceContext && !sourceContext) {
    return jsonError("Provide a valid remote document source context.");
  }

  try {
    const document = await createSharedDocument(
      body.markdown,
      typeof body.title === "string" ? body.title : undefined,
      sourceContext
    );

    return NextResponse.json({
      id: document.id,
      title: document.title
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create share link.";
    const status = message.includes("too large") ? 413 : message.includes("not configured") ? 503 : 400;

    return jsonError(message, status);
  }
}
