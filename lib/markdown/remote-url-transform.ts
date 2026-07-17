import { defaultUrlTransform } from "react-markdown";
import {
  normalizeRemoteDocumentContext,
  type RemoteDocumentContext
} from "@/lib/markdown/remote-document-context";

const schemePattern = /^[a-z][a-z\d+.-]*:/i;

function encodePathSegments(segments: string[]) {
  return segments.map((segment) => encodeURIComponent(segment)).join("/");
}

function resolveGitHubUrl(
  url: string,
  key: string,
  context: Extract<RemoteDocumentContext, { kind: "github" }>
) {
  const suffixIndex = url.search(/[?#]/);
  const relativePath = suffixIndex === -1 ? url : url.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? "" : url.slice(suffixIndex);
  const targetSegments = context.path.split("/");

  if (relativePath) {
    targetSegments.pop();
  }

  for (const encodedSegment of relativePath.split("/")) {
    let segment: string;

    try {
      segment = decodeURIComponent(encodedSegment);
    } catch {
      return "";
    }

    if (segment === "" || segment === ".") {
      continue;
    }

    if (segment === "..") {
      if (targetSegments.length === 0) {
        return "";
      }

      targetSegments.pop();
      continue;
    }

    if (segment.includes("/") || segment.includes("\\")) {
      return "";
    }

    targetSegments.push(segment);
  }

  const owner = encodeURIComponent(context.owner);
  const repo = encodeURIComponent(context.repo);
  const ref = encodePathSegments(context.ref.split("/"));
  const path = encodePathSegments(targetSegments);

  if (key === "src") {
    return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}${suffix}`;
  }

  const view = relativePath.endsWith("/") ? "tree" : "blob";
  const trailingSlash = relativePath.endsWith("/") && path ? "/" : "";
  return `https://github.com/${owner}/${repo}/${view}/${ref}/${path}${trailingSlash}${suffix}`;
}

export function resolveRemoteMarkdownUrl(
  url: string,
  key: string,
  context?: RemoteDocumentContext
): string {
  const safeUrl = defaultUrlTransform(url);

  if (!safeUrl || safeUrl.startsWith("\\") || safeUrl.startsWith("/\\")) {
    return "";
  }

  if (
    safeUrl.startsWith("#") ||
    safeUrl.startsWith("//") ||
    safeUrl.startsWith("/") ||
    schemePattern.test(safeUrl)
  ) {
    return safeUrl;
  }

  const normalizedContext = normalizeRemoteDocumentContext(context);

  if (!normalizedContext) {
    return safeUrl;
  }

  if (normalizedContext.kind === "github") {
    return resolveGitHubUrl(safeUrl, key, normalizedContext);
  }

  try {
    return new URL(safeUrl, normalizedContext.documentUrl).toString();
  } catch {
    return "";
  }
}
