import type { ImportErrorCode } from "@/lib/server/import-errors";

type CachedSuccess = {
  kind: "success";
  markdown: string;
  resolvedUrl?: string;
};

type CachedFailure = {
  kind: "failure";
  code: ImportErrorCode;
  message: string;
  status: number;
};

export type GitHubReadmeCacheValue = CachedSuccess | CachedFailure;

type CacheEntry = {
  byteSize: number;
  expiresAt: number;
  value: GitHubReadmeCacheValue;
};

export type GitHubReadmeCacheOptions = {
  maxEntries?: number;
  maxTotalBytes?: number;
  negativeTtlMs?: number;
  now?: () => number;
  positiveTtlMs?: number;
};

export class GitHubReadmeCache {
  private readonly entries = new Map<string, CacheEntry>();
  private readonly maxEntries: number;
  private readonly maxTotalBytes: number;
  private readonly negativeTtlMs: number;
  private readonly now: () => number;
  private readonly positiveTtlMs: number;
  private totalBytes = 0;

  constructor(options: GitHubReadmeCacheOptions = {}) {
    this.maxEntries = Math.max(1, options.maxEntries ?? 128);
    this.maxTotalBytes = Math.max(1, options.maxTotalBytes ?? 16 * 1024 * 1024);
    this.negativeTtlMs = Math.max(1, options.negativeTtlMs ?? 60_000);
    this.now = options.now ?? Date.now;
    this.positiveTtlMs = Math.max(1, options.positiveTtlMs ?? 300_000);
  }

  get(key: string) {
    const entry = this.entries.get(key);

    if (!entry) {
      return undefined;
    }

    if (entry.expiresAt <= this.now()) {
      this.delete(key);
      return undefined;
    }

    this.entries.delete(key);
    this.entries.set(key, entry);
    return { ...entry.value };
  }

  setFailure(key: string, value: Omit<CachedFailure, "kind">) {
    this.set(
      key,
      {
        kind: "failure",
        code: value.code,
        message: value.message,
        status: value.status
      },
      this.negativeTtlMs
    );
  }

  setSuccess(key: string, markdown: string, resolvedUrl?: string) {
    this.set(
      key,
      { kind: "success", markdown, ...(resolvedUrl ? { resolvedUrl } : {}) },
      this.positiveTtlMs
    );
  }

  clear() {
    this.entries.clear();
    this.totalBytes = 0;
  }

  get size() {
    return this.entries.size;
  }

  get byteSize() {
    return this.totalBytes;
  }

  private set(key: string, value: GitHubReadmeCacheValue, ttlMs: number) {
    const byteSize = value.kind === "success"
      ? Buffer.byteLength(value.markdown, "utf8") + Buffer.byteLength(value.resolvedUrl ?? "", "utf8")
      : Buffer.byteLength(value.message, "utf8") + Buffer.byteLength(value.code, "utf8");

    this.delete(key);

    if (byteSize > this.maxTotalBytes) {
      return;
    }

    this.entries.set(key, {
      byteSize,
      expiresAt: this.now() + ttlMs,
      value
    });
    this.totalBytes += byteSize;

    while (this.entries.size > this.maxEntries || this.totalBytes > this.maxTotalBytes) {
      const oldestKey = this.entries.keys().next().value as string | undefined;

      if (oldestKey === undefined) {
        break;
      }

      this.delete(oldestKey);
    }
  }

  private delete(key: string) {
    const entry = this.entries.get(key);

    if (entry) {
      this.totalBytes -= entry.byteSize;
      this.entries.delete(key);
    }
  }
}

export const githubReadmeCache = new GitHubReadmeCache();
