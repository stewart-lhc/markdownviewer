import { isAllowedRemoteUrl } from "@/lib/workspace/source-parser";

export type RemoteDocumentContext =
  | { kind: "github"; owner: string; repo: string; ref: string; path: string }
  | { kind: "remote"; documentUrl: string };

const maxContextFieldLength = 4_096;
const githubOwnerPattern = /^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
const githubRepositoryPattern = /^(?!\.{1,2}$)[a-z0-9._-]{1,100}$/i;

type GitHubLocation = Extract<RemoteDocumentContext, { kind: "github" }>;

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]) {
  const actualKeys = Object.keys(value);
  return actualKeys.length === keys.length && actualKeys.every((key) => keys.includes(key));
}

function isSafeGitRef(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > maxContextFieldLength ||
    value.startsWith("/") ||
    value.endsWith("/") ||
    value.startsWith(".") ||
    value.endsWith(".") ||
    value.includes("..") ||
    value.includes("//") ||
    value.includes("@{") ||
    /[\u0000-\u0020\u007f~^:?*[\\]/.test(value)
  ) {
    return false;
  }

  return value.split("/").every((part) => part && !part.endsWith(".lock"));
}

function isSafeRepositoryPath(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > maxContextFieldLength ||
    value.startsWith("/") ||
    value.includes("\\") ||
    /^[a-z]:/i.test(value) ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return false;
  }

  return value.split("/").every((part) => part !== "" && part !== "." && part !== "..");
}

function normalizePublicUrl(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > maxContextFieldLength ||
    value !== value.trim() ||
    !isAllowedRemoteUrl(value)
  ) {
    return undefined;
  }

  return value;
}

function normalizeGitHubLocation(value: Record<string, unknown>) {
  if (
    !hasOnlyKeys(value, ["kind", "owner", "repo", "ref", "path"]) ||
    typeof value.owner !== "string" ||
    !githubOwnerPattern.test(value.owner) ||
    typeof value.repo !== "string" ||
    !githubRepositoryPattern.test(value.repo) ||
    !isSafeGitRef(value.ref) ||
    !isSafeRepositoryPath(value.path)
  ) {
    return undefined;
  }

  return {
    kind: "github" as const,
    owner: value.owner,
    repo: value.repo,
    ref: value.ref,
    path: value.path
  };
}

export function normalizeRemoteDocumentContext(
  value: unknown
): RemoteDocumentContext | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const candidate = value as Record<string, unknown>;

  if (candidate.kind === "github") {
    return normalizeGitHubLocation(candidate);
  }

  if (candidate.kind === "remote" && hasOnlyKeys(candidate, ["kind", "documentUrl"])) {
    const documentUrl = normalizePublicUrl(candidate.documentUrl);
    return documentUrl ? { kind: "remote", documentUrl } : undefined;
  }

  return undefined;
}

function decodedPathParts(url: URL) {
  try {
    return url.pathname.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  } catch {
    return undefined;
  }
}

function parseRawGitHubUrl(value: string) {
  try {
    const url = new URL(value);
    const parts = decodedPathParts(url);

    if (
      url.protocol !== "https:" ||
      url.hostname.toLowerCase() !== "raw.githubusercontent.com" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !parts ||
      parts.length < 4 ||
      !githubOwnerPattern.test(parts[0]) ||
      !githubRepositoryPattern.test(parts[1])
    ) {
      return undefined;
    }

    return { owner: parts[0], repo: parts[1], rest: parts.slice(2) };
  } catch {
    return undefined;
  }
}

function isRawGitHubUrl(value: string) {
  try {
    return new URL(value).hostname.toLowerCase() === "raw.githubusercontent.com";
  } catch {
    return false;
  }
}

function parseGitHubWebUrl(value: string) {
  try {
    const url = new URL(value);
    const parts = decodedPathParts(url);

    if (
      url.protocol !== "https:" ||
      url.hostname.toLowerCase() !== "github.com" ||
      url.username ||
      url.password ||
      !parts ||
      parts.length < 2
    ) {
      return undefined;
    }

    const owner = parts[0];
    const rawRepo = parts[1];
    const repo = rawRepo.toLowerCase().endsWith(".git")
      ? rawRepo.slice(0, -4)
      : rawRepo;

    if (!githubOwnerPattern.test(owner) || !githubRepositoryPattern.test(repo)) {
      return undefined;
    }

    if (parts.length === 2) {
      return { kind: "root" as const, owner, repo };
    }

    if (
      parts.length >= 5 &&
      (parts[2].toLowerCase() === "blob" || parts[2].toLowerCase() === "raw")
    ) {
      return {
        kind: "file" as const,
        owner,
        repo,
        ref: parts[3],
        path: parts.slice(4).join("/")
      };
    }

    return undefined;
  } catch {
    return undefined;
  }
}

function sameRepository(
  left: { owner: string; repo: string },
  right: { owner: string; repo: string }
) {
  return (
    left.owner.toLowerCase() === right.owner.toLowerCase() &&
    left.repo.toLowerCase() === right.repo.toLowerCase()
  );
}

function locationFromRawParts(
  owner: string,
  repo: string,
  refParts: string[],
  path: string
): GitHubLocation | undefined {
  return normalizeRemoteDocumentContext({
    kind: "github",
    owner,
    repo,
    ref: refParts.join("/"),
    path
  }) as GitHubLocation | undefined;
}

export function createRemoteDocumentContext(
  input: string,
  resolvedUrl: string,
  options: { githubPath?: string } = {}
): RemoteDocumentContext | undefined {
  const normalizedInput = normalizePublicUrl(typeof input === "string" ? input.trim() : input);
  const normalizedResolvedUrl = normalizePublicUrl(resolvedUrl);

  if (!normalizedInput || !normalizedResolvedUrl) {
    return undefined;
  }

  const raw = parseRawGitHubUrl(normalizedResolvedUrl);

  if (raw) {
    const web = parseGitHubWebUrl(normalizedInput);
    const inputRaw = parseRawGitHubUrl(normalizedInput);

    if (options.githubPath !== undefined) {
      if (
        !web ||
        web.kind !== "root" ||
        !sameRepository(web, raw) ||
        !isSafeRepositoryPath(options.githubPath)
      ) {
        return undefined;
      }

      const pathParts = options.githubPath.split("/");
      const rawPathParts = raw.rest.slice(-pathParts.length);

      if (
        raw.rest.length <= pathParts.length ||
        rawPathParts.some((part, index) => part !== pathParts[index])
      ) {
        return undefined;
      }

      return locationFromRawParts(
        raw.owner,
        raw.repo,
        raw.rest.slice(0, -pathParts.length),
        options.githubPath
      );
    }

    if (web?.kind === "file") {
      if (
        !sameRepository(web, raw) ||
        raw.rest[0] !== web.ref ||
        raw.rest.slice(1).join("/") !== web.path
      ) {
        return undefined;
      }

      return locationFromRawParts(raw.owner, raw.repo, [web.ref], web.path);
    }

    if (inputRaw && sameRepository(inputRaw, raw)) {
      if (inputRaw.rest.join("/") !== raw.rest.join("/")) {
        return undefined;
      }

      return locationFromRawParts(raw.owner, raw.repo, [raw.rest[0]], raw.rest.slice(1).join("/"));
    }

    return undefined;
  }

  if (parseGitHubWebUrl(normalizedInput)) {
    return undefined;
  }

  if (isRawGitHubUrl(normalizedInput) || isRawGitHubUrl(normalizedResolvedUrl)) {
    return undefined;
  }

  return { kind: "remote", documentUrl: normalizedResolvedUrl };
}
