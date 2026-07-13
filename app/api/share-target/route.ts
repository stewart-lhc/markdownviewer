import { NextResponse } from "next/server";

const maxShareTargetCharacters = 60_000;

function takeFormString(formData: FormData, name: string) {
  const value = formData.get(name);

  return typeof value === "string" ? value.trim() : "";
}

function isSharedFile(value: FormDataEntryValue | null): value is File {
  return Boolean(
    value &&
      typeof value === "object" &&
      "text" in value &&
      typeof value.text === "function" &&
      "size" in value &&
      typeof value.size === "number"
  );
}

function truncateSharedSource(source: string) {
  if (source.length <= maxShareTargetCharacters) {
    return source;
  }

  return `${source.slice(0, maxShareTargetCharacters)}\n\n<!-- Shared content was truncated before opening in Markdownviewer. -->`;
}

function buildSharedMarkdown(formData: FormData) {
  const title = takeFormString(formData, "title");
  const text = takeFormString(formData, "text");
  const url = takeFormString(formData, "url");
  const parts = [];

  if (title) {
    parts.push(`# ${title}`);
  }

  if (text) {
    parts.push(text);
  }

  if (url) {
    parts.push(title ? `[${title}](${url})` : url);
  }

  return parts.join("\n\n");
}

function redirectToWorkspace(request: Request, source?: string) {
  const url = new URL("/workspace", request.url);

  if (source?.trim()) {
    url.searchParams.set("source", truncateSharedSource(source));
  }

  return NextResponse.redirect(url, 303);
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("files");

  if (isSharedFile(file) && file.size > 0) {
    return redirectToWorkspace(request, await file.text());
  }

  const url = takeFormString(formData, "url");
  const title = takeFormString(formData, "title");
  const text = takeFormString(formData, "text");

  if (url && !title && !text) {
    return redirectToWorkspace(request, url);
  }

  return redirectToWorkspace(request, buildSharedMarkdown(formData));
}
