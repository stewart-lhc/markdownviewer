import { createHmac } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import {
  importError,
  type ImportError
} from "@/lib/server/import-errors";
import {
  getIpAddressFamily,
  getIpRateLimitIdentity
} from "@/lib/workspace/public-address";

type SqlClient = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Array<Record<string, unknown>>>;

export type HeaderReader = Pick<Headers, "get">;

export type ImportRateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
  retryAfterSeconds: number;
};

export type ImportRateLimitOptions = {
  clientAddress?: string;
  databaseUrl?: string | null;
  isProduction?: boolean;
  isVercel?: boolean;
  keyNamespace?: string;
  limit?: number;
  now?: Date;
  secret?: string | null;
  sql?: SqlClient;
  windowSeconds?: number;
};

export const importRateLimit = 20;
export const importRateLimitWindowSeconds = 60;

let postgresClient: SqlClient | null = null;
let postgresClientUrl: string | null = null;
let schemaReady: Promise<void> | null = null;

function unavailableError() {
  return importError(
    "IMPORT_RATE_LIMIT_UNAVAILABLE",
    "Remote import is temporarily unavailable.",
    503
  );
}

function getDatabaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || null;
}

function getSqlClient(databaseUrl: string) {
  if (!postgresClient || postgresClientUrl !== databaseUrl) {
    postgresClient = neon(databaseUrl) as unknown as SqlClient;
    postgresClientUrl = databaseUrl;
    schemaReady = null;
  }

  return postgresClient;
}

async function ensureSchema(sql: SqlClient) {
  schemaReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS import_rate_limits (
        client_key_hash TEXT PRIMARY KEY,
        window_started_at TIMESTAMPTZ NOT NULL,
        request_count INTEGER NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL
      )
    `;
    await sql`
      DELETE FROM import_rate_limits
      WHERE expires_at < NOW() - INTERVAL '7 days'
    `;
  })().catch((error) => {
    schemaReady = null;
    throw error;
  });

  return schemaReady;
}

function normalizeClientAddress(value: string) {
  const firstValue = value.split(",", 1)[0]?.trim() ?? "";
  return getIpAddressFamily(firstValue) === 0
    ? null
    : getIpRateLimitIdentity(firstValue);
}

export function getTrustedImportClientAddress(
  headers: HeaderReader,
  options: Pick<ImportRateLimitOptions, "clientAddress" | "isProduction" | "isVercel"> = {}
) {
  if (options.clientAddress) {
    return normalizeClientAddress(options.clientAddress);
  }

  const isVercel = options.isVercel ?? Boolean(process.env.VERCEL);
  const isProduction = options.isProduction ?? (
    isVercel || process.env.NODE_ENV === "production"
  );

  if (isVercel) {
    return normalizeClientAddress(headers.get("x-vercel-forwarded-for") ?? "");
  }

  if (isProduction) {
    return null;
  }

  const injected = headers.get("x-markdownviewer-test-client");
  return injected ? normalizeClientAddress(injected) : "127.0.0.1";
}

function hashClientAddress(address: string, secret: string, keyNamespace?: string) {
  const input = keyNamespace ? `${keyNamespace}\0${address}` : address;
  return createHmac("sha256", secret).update(input).digest("hex");
}

export async function consumeImportRateLimit(
  headers: HeaderReader,
  options: ImportRateLimitOptions = {}
): Promise<ImportRateLimitResult> {
  const isVercel = options.isVercel ?? Boolean(process.env.VERCEL);
  const isProduction = options.isProduction ?? (
    isVercel || process.env.NODE_ENV === "production"
  );
  const databaseUrl = options.databaseUrl === undefined
    ? getDatabaseUrl()
    : options.databaseUrl;
  const secret = options.secret === undefined
    ? process.env.IMPORT_RATE_LIMIT_SECRET ?? null
    : options.secret;
  const clientAddress = getTrustedImportClientAddress(headers, {
    clientAddress: options.clientAddress,
    isProduction,
    isVercel
  });
  const limit = options.limit ?? importRateLimit;
  const windowSeconds = options.windowSeconds ?? importRateLimitWindowSeconds;
  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const windowMs = windowSeconds * 1_000;
  const windowStartMs = Math.floor(nowMs / windowMs) * windowMs;
  const resetMs = windowStartMs + windowMs;
  const resetSeconds = Math.max(1, Math.ceil((resetMs - nowMs) / 1_000));

  if (!clientAddress) {
    throw unavailableError();
  }

  if (!databaseUrl && !options.sql) {
    if (isProduction) {
      throw unavailableError();
    }

    return {
      allowed: true,
      limit,
      remaining: limit,
      resetSeconds,
      retryAfterSeconds: resetSeconds
    };
  }

  const effectiveSecret = secret || (isProduction ? null : "markdownviewer-local-import-rate-limit");

  if (!effectiveSecret || (isProduction && effectiveSecret.length < 32)) {
    throw unavailableError();
  }

  const sql = options.sql ?? getSqlClient(databaseUrl as string);
  const keyHash = hashClientAddress(
    clientAddress,
    effectiveSecret,
    options.keyNamespace
  );

  try {
    await ensureSchema(sql);
    const rows = await sql`
      WITH rate_window AS (
        SELECT
          to_timestamp(
            FLOOR(EXTRACT(EPOCH FROM NOW()) / ${windowSeconds}) * ${windowSeconds}
          ) AS window_started_at,
          to_timestamp(
            (FLOOR(EXTRACT(EPOCH FROM NOW()) / ${windowSeconds}) + 1) * ${windowSeconds}
          ) AS expires_at
      ), upserted AS (
        INSERT INTO import_rate_limits (
          client_key_hash,
          window_started_at,
          request_count,
          expires_at
        )
        SELECT ${keyHash}, window_started_at, 1, expires_at
        FROM rate_window
        ON CONFLICT (client_key_hash) DO UPDATE SET
          window_started_at = CASE
            WHEN import_rate_limits.expires_at <= NOW()
              THEN excluded.window_started_at
            ELSE import_rate_limits.window_started_at
          END,
          request_count = CASE
            WHEN import_rate_limits.expires_at <= NOW()
              THEN 1
            ELSE LEAST(import_rate_limits.request_count + 1, ${limit + 1})
          END,
          expires_at = CASE
            WHEN import_rate_limits.expires_at <= NOW()
              THEN excluded.expires_at
            ELSE import_rate_limits.expires_at
          END
        RETURNING request_count, expires_at
      )
      SELECT
        request_count,
        GREATEST(
          1,
          CEIL(EXTRACT(EPOCH FROM (expires_at - NOW())))::integer
        ) AS reset_seconds
      FROM upserted
    `;
    const count = Number(rows[0]?.request_count);
    const databaseResetSeconds = Number(rows[0]?.reset_seconds);

    if (!Number.isInteger(count) || count < 1) {
      throw new Error("Invalid import rate-limit response.");
    }

    return {
      allowed: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      resetSeconds: Number.isInteger(databaseResetSeconds) && databaseResetSeconds > 0
        ? databaseResetSeconds
        : resetSeconds,
      retryAfterSeconds: Number.isInteger(databaseResetSeconds) && databaseResetSeconds > 0
        ? databaseResetSeconds
        : resetSeconds
    };
  } catch {
    throw unavailableError();
  }
}

export function importRateLimitHeaders(result: ImportRateLimitResult) {
  return {
    "RateLimit-Limit": String(result.limit),
    "RateLimit-Remaining": String(result.remaining),
    "RateLimit-Reset": String(result.resetSeconds),
    ...(result.allowed ? {} : { "Retry-After": String(result.retryAfterSeconds) })
  };
}

export function importRateLimitExceededError(): ImportError {
  return importError(
    "IMPORT_RATE_LIMITED",
    "Too many remote imports. Try again shortly.",
    429
  );
}

export async function enforceImportRateLimit(headers: HeaderReader) {
  const result = await consumeImportRateLimit(headers);

  if (!result.allowed) {
    throw importRateLimitExceededError();
  }

  return result;
}
