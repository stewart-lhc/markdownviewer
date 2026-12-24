import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

let patternsPath;
try {
  patternsPath = fileURLToPath(
    new URL("../lib/share/share-id-patterns.json", import.meta.url)
  );
} catch {
  // Vite rewrites import.meta.url during tests. npm scripts run from the repo root.
  patternsPath = path.resolve(
    process.cwd(),
    "lib",
    "share",
    "share-id-patterns.json"
  );
}
const shareIdPatterns = JSON.parse(readFileSync(patternsPath, "utf8"));
const currentStoredShareIdPattern = new RegExp(shareIdPatterns.current);
const historicalStoredShareIdPattern = new RegExp(shareIdPatterns.historical);

const sharePrefix = "shares/";
const maxStatsPages = 10_000;
const storageTargets = new Set(["local", "blob"]);
const allowedDeleteReasons = new Set([
  "abuse",
  "copyright",
  "malware",
  "privacy",
  "owner-request",
  "test"
]);

export const defaultShareStorageThresholds = Object.freeze({
  budgetBytes: 1024 ** 3,
  warningPercent: 70,
  criticalPercent: 90,
  dailyGrowthWarningBytes: 100 * 1024 ** 2,
  dailyGrowthWarningObjects: 250
});

class ShareAdminError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ShareAdminError";
    this.code = code;
  }
}

function adminError(code, message) {
  return new ShareAdminError(code, message);
}

export function isStoredShareIdCandidate(value) {
  return (
    typeof value === "string" &&
    (currentStoredShareIdPattern.test(value) ||
      historicalStoredShareIdPattern.test(value))
  );
}

function getSharePathname(id) {
  return `${sharePrefix}${id}.json`;
}

function hashShareId(id) {
  return createHash("sha256").update(id).digest("hex").slice(0, 16);
}

function isoTimestamp(now) {
  return now().toISOString();
}

function notFoundDeletionResult(id, reason, storage, now) {
  return {
    action: "delete",
    result: "not-found",
    storage,
    reason,
    idHash: hashShareId(id),
    bytes: 0,
    timestamp: isoTimestamp(now)
  };
}

function requireStorageTarget(value) {
  if (!storageTargets.has(value)) {
    throw adminError(
      "SHARE_ADMIN_INVALID_STORAGE_TARGET",
      "Storage must be explicitly set to local or blob."
    );
  }
  return value;
}

function requireFiniteNumber(env, name, fallback, { min, max = Infinity }) {
  const raw = env[name];
  const value = raw === undefined || raw === "" ? fallback : Number(raw);

  if (!Number.isFinite(value) || value < min || value > max) {
    throw adminError(
      "SHARE_ADMIN_INVALID_CONFIGURATION",
      `Invalid numeric configuration for ${name}.`
    );
  }

  return value;
}

export function readShareStorageThresholds(env = process.env) {
  const thresholds = {
    budgetBytes: requireFiniteNumber(
      env,
      "MARKDOWNVIEWER_SHARE_STORAGE_BUDGET_BYTES",
      defaultShareStorageThresholds.budgetBytes,
      { min: 1 }
    ),
    warningPercent: requireFiniteNumber(
      env,
      "MARKDOWNVIEWER_SHARE_STORAGE_WARNING_PERCENT",
      defaultShareStorageThresholds.warningPercent,
      { min: 0, max: 100 }
    ),
    criticalPercent: requireFiniteNumber(
      env,
      "MARKDOWNVIEWER_SHARE_STORAGE_CRITICAL_PERCENT",
      defaultShareStorageThresholds.criticalPercent,
      { min: 0, max: 100 }
    ),
    dailyGrowthWarningBytes: requireFiniteNumber(
      env,
      "MARKDOWNVIEWER_SHARE_DAILY_GROWTH_WARNING_BYTES",
      defaultShareStorageThresholds.dailyGrowthWarningBytes,
      { min: 0 }
    ),
    dailyGrowthWarningObjects: requireFiniteNumber(
      env,
      "MARKDOWNVIEWER_SHARE_DAILY_GROWTH_WARNING_OBJECTS",
      defaultShareStorageThresholds.dailyGrowthWarningObjects,
      { min: 0 }
    )
  };

  if (thresholds.warningPercent > thresholds.criticalPercent) {
    throw adminError(
      "SHARE_ADMIN_INVALID_CONFIGURATION",
      "Warning percent must not exceed critical percent."
    );
  }

  return thresholds;
}

export function statusExitCode(status) {
  if (status === "ok") return 0;
  if (status === "warning") return 1;
  if (status === "critical") return 2;
  return 3;
}

export async function getShareStorageStats({
  adapter,
  env = process.env,
  now = () => new Date()
}) {
  if (!adapter || typeof adapter.listPage !== "function") {
    throw adminError("SHARE_ADMIN_INVALID_ADAPTER", "A storage adapter is required.");
  }

  const thresholds = readShareStorageThresholds(env);
  const storage = requireStorageTarget(adapter.storage);
  const currentTime = now();
  const cutoff = currentTime.getTime() - 24 * 60 * 60 * 1000;
  let cursor;
  let objects = 0;
  let bytes = 0;
  let growth24hObjects = 0;
  let growth24hBytes = 0;
  let pageCount = 0;
  const seenCursors = new Set();

  do {
    pageCount += 1;
    if (pageCount > maxStatsPages) {
      throw adminError(
        "SHARE_ADMIN_INVALID_STORAGE_RESPONSE",
        "Storage pagination exceeded the safety limit."
      );
    }

    const page = await adapter.listPage({
      prefix: sharePrefix,
      cursor,
      limit: 1000
    });

    if (
      !page ||
      !Array.isArray(page.objects) ||
      typeof page.hasMore !== "boolean"
    ) {
      throw adminError("SHARE_ADMIN_INVALID_STORAGE_RESPONSE", "Invalid storage list response.");
    }

    for (const object of page.objects) {
      if (
        typeof object?.pathname !== "string" ||
        !object.pathname.startsWith(sharePrefix) ||
        !Number.isFinite(object.size) ||
        object.size < 0
      ) {
        throw adminError(
          "SHARE_ADMIN_INVALID_STORAGE_RESPONSE",
          "Invalid object metadata in storage list response."
        );
      }

      const uploadedAt = new Date(object.uploadedAt);
      if (Number.isNaN(uploadedAt.getTime())) {
        throw adminError(
          "SHARE_ADMIN_INVALID_STORAGE_RESPONSE",
          "Invalid upload timestamp in storage list response."
        );
      }

      objects += 1;
      bytes += object.size;
      if (uploadedAt.getTime() >= cutoff) {
        growth24hObjects += 1;
        growth24hBytes += object.size;
      }
    }

    if (page.hasMore) {
      if (
        typeof page.cursor !== "string" ||
        !page.cursor ||
        seenCursors.has(page.cursor)
      ) {
        throw adminError(
          "SHARE_ADMIN_INVALID_STORAGE_RESPONSE",
          "Storage pagination did not provide a new cursor."
        );
      }
      seenCursors.add(page.cursor);
      cursor = page.cursor;
    } else {
      cursor = undefined;
    }
  } while (cursor);

  const usagePercent = Number(((bytes / thresholds.budgetBytes) * 100).toFixed(2));
  let result = "ok";

  if (usagePercent >= thresholds.criticalPercent) {
    result = "critical";
  } else if (
    usagePercent >= thresholds.warningPercent ||
    growth24hBytes >= thresholds.dailyGrowthWarningBytes ||
    growth24hObjects >= thresholds.dailyGrowthWarningObjects
  ) {
    result = "warning";
  }

  return {
    action: "stats",
    result,
    storage,
    objects,
    bytes,
    growth24hObjects,
    growth24hBytes,
    budgetBytes: thresholds.budgetBytes,
    usagePercent,
    warningPercent: thresholds.warningPercent,
    criticalPercent: thresholds.criticalPercent,
    dailyGrowthWarningBytes: thresholds.dailyGrowthWarningBytes,
    dailyGrowthWarningObjects: thresholds.dailyGrowthWarningObjects,
    timestamp: currentTime.toISOString()
  };
}

export async function deleteStoredShare(
  id,
  reason,
  { adapter, now = () => new Date() }
) {
  if (!isStoredShareIdCandidate(id)) {
    throw adminError("SHARE_ADMIN_INVALID_ID", "A stored share ID is required.");
  }
  if (!allowedDeleteReasons.has(reason)) {
    throw adminError("SHARE_ADMIN_INVALID_REASON", "A supported deletion reason is required.");
  }
  if (
    !adapter ||
    typeof adapter.head !== "function" ||
    typeof adapter.delete !== "function" ||
    typeof adapter.isNotFoundError !== "function"
  ) {
    throw adminError("SHARE_ADMIN_INVALID_ADAPTER", "A storage adapter is required.");
  }

  const storage = requireStorageTarget(adapter.storage);

  const pathname = getSharePathname(id);
  let metadata;

  try {
    metadata = await adapter.head(pathname);
  } catch (error) {
    if (!adapter.isNotFoundError(error)) {
      throw error;
    }

    return notFoundDeletionResult(id, reason, storage, now);
  }

  if (
    metadata?.pathname !== pathname ||
    typeof metadata.etag !== "string" ||
    !metadata.etag ||
    !Number.isFinite(metadata.size) ||
    metadata.size < 0
  ) {
    throw adminError(
      "SHARE_ADMIN_OBJECT_MISMATCH",
      "Storage metadata does not match the requested object."
    );
  }

  try {
    await adapter.delete(pathname, { ifMatch: metadata.etag });
  } catch (error) {
    if (!adapter.isNotFoundError(error)) {
      throw error;
    }
    return notFoundDeletionResult(id, reason, storage, now);
  }

  return {
    action: "delete",
    result: "deleted",
    storage,
    reason,
    idHash: hashShareId(id),
    bytes: metadata.size,
    timestamp: isoTimestamp(now)
  };
}

function localPathFromPathname(directory, pathname) {
  if (!pathname.startsWith(sharePrefix)) {
    throw adminError("SHARE_ADMIN_INVALID_PATHNAME", "Invalid share object pathname.");
  }

  const fileName = pathname.slice(sharePrefix.length);
  if (!fileName.endsWith(".json")) {
    throw adminError("SHARE_ADMIN_INVALID_PATHNAME", "Invalid share object pathname.");
  }

  const id = fileName.slice(0, -".json".length);
  if (!isStoredShareIdCandidate(id)) {
    throw adminError("SHARE_ADMIN_INVALID_PATHNAME", "Invalid share object pathname.");
  }

  return path.join(directory, fileName);
}

function localEtag(file) {
  return [
    file.dev,
    file.ino,
    file.size,
    file.mtimeNs,
    file.ctimeNs
  ].join(":");
}

export function createLocalShareAdapter(directory) {
  const resolvedDirectory = path.resolve(directory);

  // Rehearsal only: Node cannot atomically unlink-if-stat. This stronger
  // fingerprint narrows TOCTOU risk, but production deletion must use Blob ETags.
  return {
    storage: "local",
    async head(pathname) {
      const file = await stat(
        localPathFromPathname(resolvedDirectory, pathname),
        { bigint: true }
      );
      if (!file.isFile()) {
        throw adminError("SHARE_ADMIN_NOT_A_FILE", "The backing object is not a file.");
      }
      return {
        pathname,
        size: Number(file.size),
        uploadedAt: file.birthtime,
        etag: localEtag(file)
      };
    },

    async delete(pathname, { ifMatch } = {}) {
      const filePath = localPathFromPathname(resolvedDirectory, pathname);
      const file = await stat(filePath, { bigint: true });
      if (!ifMatch || localEtag(file) !== ifMatch) {
        throw adminError(
          "SHARE_ADMIN_PRECONDITION_FAILED",
          "The backing object changed after it was inspected."
        );
      }
      await unlink(filePath);
    },

    isNotFoundError(error) {
      return Boolean(error && typeof error === "object" && error.code === "ENOENT");
    },

    async listPage({ cursor }) {
      if (cursor) {
        return { objects: [], hasMore: false };
      }

      let entries;
      try {
        entries = await readdir(resolvedDirectory, { withFileTypes: true });
      } catch (error) {
        if (error && typeof error === "object" && error.code === "ENOENT") {
          return { objects: [], hasMore: false };
        }
        throw error;
      }

      const objects = [];
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
        const file = await stat(path.join(resolvedDirectory, entry.name), {
          bigint: true
        });
        objects.push({
          pathname: `${sharePrefix}${entry.name}`,
          size: Number(file.size),
          uploadedAt: file.birthtime,
          etag: localEtag(file)
        });
      }
      return { objects, hasMore: false };
    }
  };
}

export async function createBlobShareAdapter(blobModule, commandOptions = {}) {
  const blob = blobModule || (await import("@vercel/blob"));

  return {
    storage: "blob",
    async head(pathname) {
      return blob.head(pathname, commandOptions);
    },
    async delete(pathname, options) {
      return blob.del(pathname, { ...options, ...commandOptions });
    },
    isNotFoundError(error) {
      return error instanceof blob.BlobNotFoundError;
    },
    async listPage(options) {
      const result = await blob.list({ ...options, ...commandOptions });
      return {
        objects: result.blobs.map((entry) => ({
          pathname: entry.pathname,
          size: entry.size,
          uploadedAt: entry.uploadedAt,
          etag: entry.etag
        })),
        cursor: result.hasMore ? result.cursor : undefined,
        hasMore: result.hasMore
      };
    }
  };
}

export async function createShareAdapter(storage, env = process.env) {
  const target = requireStorageTarget(storage);

  if (target === "local") {
    const directory = env.MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY;
    if (!directory || !path.isAbsolute(directory)) {
      throw adminError(
        "SHARE_ADMIN_LOCAL_DIRECTORY_REQUIRED",
        "Local storage requires an explicit absolute directory."
      );
    }
    return createLocalShareAdapter(directory);
  }

  const hasToken = Boolean(env.BLOB_READ_WRITE_TOKEN);
  const hasOidc = Boolean(env.BLOB_STORE_ID && env.VERCEL_OIDC_TOKEN);
  if (!hasToken && !hasOidc) {
    throw adminError(
      "SHARE_ADMIN_BLOB_CREDENTIALS_REQUIRED",
      "Blob storage requires explicit credentials."
    );
  }
  const commandOptions = hasToken
    ? { token: env.BLOB_READ_WRITE_TOKEN }
    : {
        storeId: env.BLOB_STORE_ID,
        oidcToken: env.VERCEL_OIDC_TOKEN
      };
  return createBlobShareAdapter(undefined, commandOptions);
}

function parseCliArguments(argv) {
  const storageFlag = argv.indexOf("--storage");
  if (
    storageFlag < 0 ||
    storageFlag !== argv.lastIndexOf("--storage") ||
    storageFlag + 1 >= argv.length
  ) {
    throw adminError(
      "SHARE_ADMIN_INVALID_ARGUMENTS",
      "Usage requires --storage local|blob."
    );
  }

  const storage = requireStorageTarget(argv[storageFlag + 1]);
  const commandArguments = argv.filter(
    (_value, index) => index !== storageFlag && index !== storageFlag + 1
  );

  if (commandArguments.length === 1 && commandArguments[0] === "stats") {
    return { command: "stats", storage };
  }

  if (
    commandArguments.length !== 4 ||
    commandArguments[0] !== "delete" ||
    commandArguments[2] !== "--reason"
  ) {
    throw adminError(
      "SHARE_ADMIN_INVALID_ARGUMENTS",
      "Usage: delete <stored-id> --reason <reason> --storage local|blob."
    );
  }
  return {
    command: "delete",
    id: commandArguments[1],
    reason: commandArguments[3],
    storage
  };
}

function inferCliAction(argv) {
  const storageFlag = argv.indexOf("--storage");
  const commandArguments = storageFlag >= 0
    ? argv.filter(
        (_value, index) => index !== storageFlag && index !== storageFlag + 1
      )
    : argv;
  return commandArguments[0] === "delete" ? "delete" : "stats";
}

export async function runShareAdminCli(
  argv,
  {
    env = process.env,
    now = () => new Date(),
    adapter: suppliedAdapter
  } = {}
) {
  const parsed = parseCliArguments(argv);
  const adapter = suppliedAdapter || (await createShareAdapter(parsed.storage, env));

  if (adapter.storage !== parsed.storage) {
    throw adminError(
      "SHARE_ADMIN_STORAGE_TARGET_MISMATCH",
      "The adapter does not match the explicit storage target."
    );
  }

  if (parsed.command === "stats") {
    const output = await getShareStorageStats({ adapter, env, now });
    return { output, exitCode: statusExitCode(output.result) };
  }

  const output = await deleteStoredShare(parsed.id, parsed.reason, {
    adapter,
    now
  });
  return { output, exitCode: 0 };
}

export function isMainModule(metaUrl = import.meta.url, argv1 = process.argv[1]) {
  if (!argv1) return false;
  const currentPath = path.resolve(fileURLToPath(metaUrl));
  const invokedPath = path.resolve(argv1);
  return process.platform === "win32"
    ? currentPath.toLowerCase() === invokedPath.toLowerCase()
    : currentPath === invokedPath;
}

export function formatShareAdminFailure(
  error,
  action,
  storage,
  now = () => new Date()
) {
  return {
    action: action === "delete" ? "delete" : "stats",
    result: "error",
    storage: storageTargets.has(storage) ? storage : "unknown",
    code:
      error instanceof ShareAdminError
        ? error.code
        : "SHARE_ADMIN_OPERATION_FAILED",
    timestamp: now().toISOString()
  };
}

if (isMainModule()) {
  try {
    const { output, exitCode } = await runShareAdminCli(process.argv.slice(2));
    process.stdout.write(`${JSON.stringify(output)}\n`);
    process.exitCode = exitCode;
  } catch (error) {
    const commandArguments = process.argv.slice(2);
    const storageIndex = process.argv.indexOf("--storage");
    const output = formatShareAdminFailure(
      error,
      inferCliAction(commandArguments),
      storageIndex >= 0 ? process.argv[storageIndex + 1] : undefined
    );
    process.stderr.write(`${JSON.stringify(output)}\n`);
    process.exitCode = 3;
  }
}
