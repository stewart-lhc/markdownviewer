import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isStoredShareIdCandidate as isStoredShareIdCandidateTs } from "@/lib/share/share-id";

const temporaryDirectories = new Set<string>();
const projectRoot = process.cwd();
const originalEnv = { ...process.env };
// Real npm subprocesses can be delayed by process startup and full-suite resource contention.
const npmSubprocessTimeoutMs = 60_000;

async function loadAdminModule() {
  return import(pathToFileURL(path.join(projectRoot, "scripts", "share-admin.mjs")).href);
}

async function createTemporaryDirectory(name: string) {
  const directory = path.join("D:\\tmp\\markdownviewer-issue8-task2b", `${name}-${crypto.randomUUID()}`);
  await mkdir(directory, { recursive: true });
  temporaryDirectories.add(directory);
  return directory;
}

function safeSubprocessEnv(directory: string, extra: Record<string, string> = {}) {
  const env = { ...process.env };
  for (const name of [
    "BLOB_READ_WRITE_TOKEN",
    "BLOB_STORE_ID",
    "VERCEL_OIDC_TOKEN",
    "VERCEL",
    "VERCEL_ENV",
    "VERCEL_URL",
    "VERCEL_PROJECT_PRODUCTION_URL"
  ]) {
    delete env[name];
  }

  return {
    ...env,
    TEMP: "D:\\tmp\\markdownviewer-issue8-task2b",
    TMP: "D:\\tmp\\markdownviewer-issue8-task2b",
    MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY: directory,
    ...extra
  };
}

function storedSharePayload(id: string, markdown = "# CLI rehearsal") {
  return JSON.stringify({
    createdAt: "2026-07-17T00:00:00.000Z",
    contentHash: createHash("sha256").update(markdown).digest("hex"),
    id,
    markdown,
    title: "CLI rehearsal"
  });
}

afterEach(async () => {
  process.env = { ...originalEnv };
  vi.resetModules();
  await Promise.all(
    [...temporaryDirectories].map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  );
  temporaryDirectories.clear();
  vi.restoreAllMocks();
});

describe("share admin ID contract", () => {
  it("keeps the ESM and TypeScript validators aligned on stored-ID vectors", async () => {
    const { isStoredShareIdCandidate } = await loadAdminModule();
    const vectors = [
      "s_0123456789abcdef01234567_release-notes",
      "readme-preview-AbCd_123",
      "md-abcd_123",
      "starter",
      "starter-doc",
      "s_0123456789ABCDEF01234567_uppercase",
      "s_0123456789abcdef01234567_../escape",
      "readme-preview-AbCd/123",
      "readme-preview-AbCd\\123",
      ".",
      "..",
      ""
    ];

    for (const value of vectors) {
      expect(isStoredShareIdCandidate(value), value).toBe(
        isStoredShareIdCandidateTs(value)
      );
    }
  });
});

describe("share admin deletion", () => {
  it("requires a safe stored candidate, a fixed reason and an exact backing object", async () => {
    const { deleteStoredShare } = await loadAdminModule();
    const adapter = {
      storage: "local",
      head: vi.fn(),
      delete: vi.fn(),
      isNotFoundError: () => false
    };

    await expect(deleteStoredShare("../starter", "test", { adapter })).rejects.toMatchObject({
      code: "SHARE_ADMIN_INVALID_ID"
    });
    await expect(deleteStoredShare("starter", "test", { adapter })).rejects.toMatchObject({
      code: "SHARE_ADMIN_INVALID_ID"
    });
    await expect(
      deleteStoredShare("s_0123456789abcdef01234567_release", "because", { adapter })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_INVALID_REASON" });
    expect(adapter.head).not.toHaveBeenCalled();
  });

  it("uses head metadata and deletes the exact pathname with ETag protection", async () => {
    const { deleteStoredShare } = await loadAdminModule();
    const id = "s_0123456789abcdef01234567_release";
    const pathname = `shares/${id}.json`;
    const adapter = {
      storage: "blob",
      head: vi.fn().mockResolvedValue({ pathname, size: 321, etag: "etag-1" }),
      delete: vi.fn().mockResolvedValue(undefined),
      isNotFoundError: () => false
    };

    const result = await deleteStoredShare(id, "privacy", {
      adapter,
      now: () => new Date("2026-07-17T01:02:03.000Z")
    });

    expect(adapter.head).toHaveBeenCalledWith(pathname);
    expect(adapter.delete).toHaveBeenCalledWith(pathname, { ifMatch: "etag-1" });
    expect(result).toEqual({
      action: "delete",
      result: "deleted",
      storage: "blob",
      reason: "privacy",
      idHash: createHash("sha256").update(id).digest("hex").slice(0, 16),
      bytes: 321,
      timestamp: "2026-07-17T01:02:03.000Z"
    });
    expect(JSON.stringify(result)).not.toContain(id);
  });

  it("is idempotent only for the adapter's explicit not-found error", async () => {
    const { deleteStoredShare } = await loadAdminModule();
    const id = "md-abcd_123";
    const notFound = Object.assign(new Error("not found"), { code: "ENOENT" });
    const authFailure = new Error("token=must-not-leak");

    const missing = await deleteStoredShare(id, "owner-request", {
      adapter: {
        storage: "local",
        head: vi.fn().mockRejectedValue(notFound),
        delete: vi.fn(),
        isNotFoundError: (error: unknown) => error === notFound
      },
      now: () => new Date("2026-07-17T00:00:00.000Z")
    });
    expect(missing.result).toBe("not-found");

    const disappeared = await deleteStoredShare(id, "owner-request", {
      adapter: {
        storage: "local",
        head: vi.fn().mockResolvedValue({
          pathname: `shares/${id}.json`,
          size: 12,
          etag: "etag-before-delete"
        }),
        delete: vi.fn().mockRejectedValue(notFound),
        isNotFoundError: (error: unknown) => error === notFound
      },
      now: () => new Date("2026-07-17T00:00:00.000Z")
    });
    expect(disappeared.result).toBe("not-found");

    await expect(
      deleteStoredShare(id, "owner-request", {
        adapter: {
          storage: "local",
          head: vi.fn().mockRejectedValue(authFailure),
          delete: vi.fn(),
          isNotFoundError: () => false
        }
      })
    ).rejects.toBe(authFailure);
  });

  it("fails closed when head metadata is not for the requested backing object", async () => {
    const { deleteStoredShare } = await loadAdminModule();
    const id = "s_0123456789abcdef01234567_release";

    await expect(
      deleteStoredShare(id, "test", {
        adapter: {
          storage: "blob",
          head: vi.fn().mockResolvedValue({
            pathname: "shares/another.json",
            size: 1,
            etag: "etag"
          }),
          delete: vi.fn(),
          isNotFoundError: () => false
        }
      })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_OBJECT_MISMATCH" });
  });

  it("treats only the Blob SDK not-found class as idempotent and propagates precondition failures", async () => {
    const {
      createBlobShareAdapter,
      deleteStoredShare
    } = await loadAdminModule();
    const id = "s_0123456789abcdef01234567_blob";
    const pathname = `shares/${id}.json`;
    class FakeBlobNotFoundError extends Error {}
    class FakeBlobPreconditionFailedError extends Error {}
    const head = vi.fn();
    const del = vi.fn();
    const adapter = await createBlobShareAdapter({
      BlobNotFoundError: FakeBlobNotFoundError,
      head,
      del,
      list: vi.fn()
    });

    head.mockRejectedValueOnce(new FakeBlobNotFoundError());
    await expect(deleteStoredShare(id, "abuse", { adapter })).resolves.toMatchObject({
      result: "not-found"
    });

    const lookalike = Object.assign(new Error("not found"), {
      name: "BlobNotFoundError"
    });
    head.mockRejectedValueOnce(lookalike);
    await expect(deleteStoredShare(id, "abuse", { adapter })).rejects.toBe(lookalike);

    const precondition = new FakeBlobPreconditionFailedError("changed");
    head.mockResolvedValueOnce({ pathname, size: 10, etag: "etag-before" });
    del.mockRejectedValueOnce(precondition);
    await expect(deleteStoredShare(id, "abuse", { adapter })).rejects.toBe(precondition);
    expect(del).toHaveBeenLastCalledWith(pathname, { ifMatch: "etag-before" });
  });

  it("physically deletes a local stored share and makes it unreadable", async () => {
    const { createLocalShareAdapter, deleteStoredShare } = await loadAdminModule();
    const directory = await createTemporaryDirectory("delete-local");
    const id = "s_0123456789abcdef01234567_local";
    const filePath = path.join(directory, `${id}.json`);
    await writeFile(filePath, "private markdown body", "utf8");

    const result = await deleteStoredShare(id, "test", {
      adapter: createLocalShareAdapter(directory)
    });

    expect(result.result).toBe("deleted");
    await expect(readFile(filePath, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
  });
});

describe("share storage stats", () => {
  it("paginates without reading bodies and aggregates total and 24h growth", async () => {
    const { getShareStorageStats } = await loadAdminModule();
    const listPage = vi
      .fn()
      .mockResolvedValueOnce({
        objects: [
          { pathname: "shares/a.json", size: 400, uploadedAt: new Date("2026-07-17T10:00:00Z") },
          { pathname: "shares/b.json", size: 600, uploadedAt: new Date("2026-07-15T10:00:00Z") }
        ],
        hasMore: true,
        cursor: "page-2"
      })
      .mockResolvedValueOnce({
        objects: [
          { pathname: "shares/c.json", size: 500, uploadedAt: new Date("2026-07-17T11:00:00Z") }
        ],
        hasMore: false
      });

    const result = await getShareStorageStats({
      adapter: { storage: "blob", listPage },
      now: () => new Date("2026-07-17T12:00:00Z"),
      env: {
        MARKDOWNVIEWER_SHARE_STORAGE_BUDGET_BYTES: "10000",
        MARKDOWNVIEWER_SHARE_STORAGE_WARNING_PERCENT: "70",
        MARKDOWNVIEWER_SHARE_STORAGE_CRITICAL_PERCENT: "90",
        MARKDOWNVIEWER_SHARE_DAILY_GROWTH_WARNING_BYTES: "1000",
        MARKDOWNVIEWER_SHARE_DAILY_GROWTH_WARNING_OBJECTS: "10"
      }
    });

    expect(listPage).toHaveBeenNthCalledWith(1, {
      prefix: "shares/",
      cursor: undefined,
      limit: 1000
    });
    expect(listPage).toHaveBeenNthCalledWith(2, {
      prefix: "shares/",
      cursor: "page-2",
      limit: 1000
    });
    expect(result).toMatchObject({
      action: "stats",
      result: "ok",
      storage: "blob",
      objects: 3,
      bytes: 1500,
      growth24hObjects: 2,
      growth24hBytes: 900,
      budgetBytes: 10000,
      usagePercent: 15,
      timestamp: "2026-07-17T12:00:00.000Z"
    });
  });

  it("uses the 1 GiB/70%/90%/100 MiB/250 defaults and reliable statuses", async () => {
    const { getShareStorageStats, statusExitCode } = await loadAdminModule();
    const now = () => new Date("2026-07-17T12:00:00Z");
    const adapter = (size: number, count = 1) => ({
      storage: "blob",
      listPage: vi.fn().mockResolvedValue({
        objects: Array.from({ length: count }, (_, index) => ({
          pathname: `shares/${index}.json`,
          size: index === 0 ? size : 0,
          uploadedAt: new Date("2026-07-17T11:00:00Z")
        })),
        hasMore: false
      })
    });

    const warning = await getShareStorageStats({ adapter: adapter(751_619_277), now, env: {} });
    const critical = await getShareStorageStats({ adapter: adapter(966_367_642), now, env: {} });
    const growthWarning = await getShareStorageStats({
      adapter: adapter(104_857_600),
      now,
      env: {}
    });
    const countWarning = await getShareStorageStats({
      adapter: adapter(0, 250),
      now,
      env: {}
    });

    expect(warning).toMatchObject({ result: "warning", budgetBytes: 1_073_741_824 });
    expect(critical.result).toBe("critical");
    expect(growthWarning.result).toBe("warning");
    expect(countWarning.result).toBe("warning");
    expect(statusExitCode("ok")).toBe(0);
    expect(statusExitCode("warning")).toBe(1);
    expect(statusExitCode("critical")).toBe(2);
  });

  it("reports an empty local directory as ok", async () => {
    const { createLocalShareAdapter, getShareStorageStats } = await loadAdminModule();
    const directory = await createTemporaryDirectory("empty-stats");
    const result = await getShareStorageStats({
      adapter: createLocalShareAdapter(directory),
      env: {},
      now: () => new Date("2026-07-17T12:00:00Z")
    });

    expect(result).toMatchObject({ result: "ok", objects: 0, bytes: 0 });
  });

  it("fails closed on missing or repeated pagination cursors", async () => {
    const { getShareStorageStats } = await loadAdminModule();

    await expect(
      getShareStorageStats({
        adapter: {
          storage: "blob",
          listPage: vi.fn().mockResolvedValue({ objects: [], hasMore: true })
        },
        env: {}
      })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_INVALID_STORAGE_RESPONSE" });

    await expect(
      getShareStorageStats({
        adapter: {
          storage: "blob",
          listPage: vi
            .fn()
            .mockResolvedValueOnce({ objects: [], hasMore: true, cursor: "same" })
            .mockResolvedValueOnce({ objects: [], hasMore: true, cursor: "same" })
        },
        env: {}
      })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_INVALID_STORAGE_RESPONSE" });
  });

  it("redacts arbitrary storage error messages and codes from CLI failures", async () => {
    const { formatShareAdminFailure } = await loadAdminModule();
    const failure = Object.assign(new Error("token=super-secret title=private"), {
      code: "TOKEN_super-secret"
    });

    const output = formatShareAdminFailure(
      failure,
      "delete",
      "blob",
      () => new Date("2026-07-17T12:00:00Z")
    );

    expect(output).toEqual({
      action: "delete",
      result: "error",
      storage: "blob",
      code: "SHARE_ADMIN_OPERATION_FAILED",
      timestamp: "2026-07-17T12:00:00.000Z"
    });
    expect(JSON.stringify(output)).not.toContain("super-secret");
    expect(JSON.stringify(output)).not.toContain("private");
  });
});

describe("share admin package CLI", () => {
  it("requires an explicit storage target and explicit credentials", async () => {
    const { runShareAdminCli } = await loadAdminModule();

    await expect(runShareAdminCli(["stats"], { env: {} })).rejects.toMatchObject({
      code: "SHARE_ADMIN_INVALID_ARGUMENTS"
    });
    await expect(
      runShareAdminCli(["stats", "--storage", "local"], { env: {} })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_LOCAL_DIRECTORY_REQUIRED" });
    await expect(
      runShareAdminCli(["stats", "--storage", "blob"], { env: {} })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_BLOB_CREDENTIALS_REQUIRED" });
    await expect(
      runShareAdminCli(["stats", "--storage", "blob"], {
        env: { MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY: "D:\\tmp\\must-not-fallback" }
      })
    ).rejects.toMatchObject({ code: "SHARE_ADMIN_BLOB_CREDENTIALS_REQUIRED" });
  });

  it("classifies a storage-first delete failure as delete without echoing its ID", async () => {
    const directory = await createTemporaryDirectory("storage-first-failure");
    const id = "starter";
    const result = spawnSync(
      process.env.ComSpec || "cmd.exe",
      [
        "/d",
        "/s",
        "/c",
        `npm run share:admin -- --storage local delete ${id} --reason test`
      ],
      {
        cwd: projectRoot,
        env: safeSubprocessEnv(directory),
        encoding: "utf8",
        windowsHide: true
      }
    );

    expect(result.status).toBe(3);
    const output = JSON.parse(result.stderr.trim().split(/\r?\n/).at(-1)!);
    expect(output).toEqual({
      action: "delete",
      result: "error",
      storage: "local",
      code: "SHARE_ADMIN_INVALID_ID",
      timestamp: expect.any(String)
    });
    expect(JSON.stringify(output)).not.toContain(id);
  }, npmSubprocessTimeoutMs);

  it("runs stats through npm on Windows with an explicitly isolated local adapter", async () => {
    const directory = await createTemporaryDirectory("subprocess-ok");
    const result = spawnSync(
      process.env.ComSpec || "cmd.exe",
      ["/d", "/s", "/c", "npm run share:admin -- stats --storage local"],
      {
        cwd: projectRoot,
        env: safeSubprocessEnv(directory),
        encoding: "utf8",
        windowsHide: true
      }
    );

    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1)!)).toMatchObject({
      action: "stats",
      result: "ok",
      storage: "local",
      objects: 0
    });
  }, npmSubprocessTimeoutMs);

  it("returns a nonzero exit for a controlled warning without exposing remote env", async () => {
    const directory = await createTemporaryDirectory("subprocess-warning");
    await writeFile(path.join(directory, "budget.json"), "12345", "utf8");
    const result = spawnSync(
      process.env.ComSpec || "cmd.exe",
      ["/d", "/s", "/c", "npm run share:admin -- stats --storage local"],
      {
        cwd: projectRoot,
        env: safeSubprocessEnv(directory, {
          MARKDOWNVIEWER_SHARE_STORAGE_BUDGET_BYTES: "5",
          MARKDOWNVIEWER_SHARE_STORAGE_WARNING_PERCENT: "70",
          MARKDOWNVIEWER_SHARE_STORAGE_CRITICAL_PERCENT: "90"
        }),
        encoding: "utf8",
        windowsHide: true
      }
    );

    expect(result.status).toBe(2);
    expect(JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1)!)).toMatchObject({
      action: "stats",
      result: "critical",
      storage: "local"
    });
  }, npmSubprocessTimeoutMs);

  it("deletes through the real npm CLI and makes the share unreadable to the application", async () => {
    const directory = await createTemporaryDirectory("subprocess-delete");
    const id = "s_222222222222222222222222_cli-rehearsal";
    await writeFile(
      path.join(directory, `${id}.json`),
      storedSharePayload(id),
      "utf8"
    );

    process.env = safeSubprocessEnv(directory);
    vi.resetModules();
    const { getSharedDocument: getBeforeDelete } = await import(
      "@/lib/share/share-store"
    );
    await expect(getBeforeDelete(id)).resolves.toMatchObject({
      id,
      markdown: "# CLI rehearsal"
    });

    const result = spawnSync(
      process.env.ComSpec || "cmd.exe",
      [
        "/d",
        "/s",
        "/c",
        `npm run share:admin -- delete ${id} --reason test --storage local`
      ],
      {
        cwd: projectRoot,
        env: safeSubprocessEnv(directory),
        encoding: "utf8",
        windowsHide: true
      }
    );

    expect(result.status, result.stderr).toBe(0);
    const output = JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1)!);
    expect(output).toMatchObject({
      action: "delete",
      result: "deleted",
      storage: "local",
      reason: "test"
    });
    expect(JSON.stringify(output)).not.toContain(id);

    vi.resetModules();
    const { getSharedDocument: getAfterDelete } = await import(
      "@/lib/share/share-store"
    );
    await expect(getAfterDelete(id)).resolves.toBeNull();
  }, npmSubprocessTimeoutMs);
});
