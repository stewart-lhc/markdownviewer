import { describe, expect, it, vi } from "vitest";
import { consumeImportRateLimit } from "@/lib/server/import-rate-limit";
import {
  consumeShareRateLimit,
  shareRateLimitHeaders
} from "@/lib/server/share-rate-limit";

function createPersistentSqlState() {
  const counts = new Map<string, number>();
  const keyHashes: string[] = [];

  function client() {
    return vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const statement = strings.join("?");

      if (!statement.includes("INSERT INTO import_rate_limits")) {
        return [];
      }

      const keyHash = String(values.find(
        (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value)
      ));
      const saturation = Number(values.at(-1));
      const count = Math.min((counts.get(keyHash) ?? 0) + 1, saturation);
      counts.set(keyHash, count);
      keyHashes.push(keyHash);

      return [{ request_count: count, reset_seconds: 50 }];
    });
  }

  return { client, counts, keyHashes };
}

const productionOptions = {
  clientAddress: "203.0.113.18",
  databaseUrl: "postgresql://share-test",
  isProduction: true,
  isVercel: true,
  secret: "a-secure-import-rate-limit-secret-1234"
} as const;

describe("persistent share rate limiter", () => {
  it("enforces 5/10m and 20/24h across independent handler SQL clients", async () => {
    const shared = createPersistentSqlState();
    const results = [];

    for (let index = 0; index < 6; index += 1) {
      results.push(await consumeShareRateLimit(new Headers(), {
        ...productionOptions,
        sql: shared.client()
      }));
    }

    expect(results.slice(0, 5).every((result) => result.allowed)).toBe(true);
    expect(results[5]).toMatchObject({
      allowed: false,
      limit: 5,
      remaining: 0,
      retryAfterSeconds: 50
    });
    expect(shared.counts.size).toBe(2);
  });

  it("enforces the daily window independently of a permissive short window", async () => {
    const shared = createPersistentSqlState();
    const options = {
      ...productionOptions,
      dailyLimit: 1,
      shortLimit: 100,
      sql: shared.client()
    };

    expect((await consumeShareRateLimit(new Headers(), options)).allowed).toBe(true);
    const second = await consumeShareRateLimit(new Headers(), options);

    expect(second).toMatchObject({
      allowed: false,
      limit: 1,
      remaining: 0
    });
  });

  it("keeps clients independent while aggregating IPv6 privacy addresses to /64", async () => {
    const shared = createPersistentSqlState();
    const common = {
      ...productionOptions,
      clientAddress: undefined,
      dailyLimit: 100,
      shortLimit: 1,
      sql: shared.client()
    };
    const first = await consumeShareRateLimit(
      new Headers({
        "x-vercel-forwarded-for": "2606:4700:0000:0000:1111:2222:3333:4444"
      }),
      common
    );
    const equivalent = await consumeShareRateLimit(
      new Headers({
        "x-vercel-forwarded-for": "2606:4700::aaaa:bbbb:cccc:dddd"
      }),
      common
    );
    const independent = await consumeShareRateLimit(
      new Headers({ "x-vercel-forwarded-for": "203.0.113.44" }),
      common
    );

    expect(first.allowed).toBe(true);
    expect(equivalent.allowed).toBe(false);
    expect(independent.allowed).toBe(true);
  });

  it("uses isolated namespaces for import, short share, and daily share counters", async () => {
    const shared = createPersistentSqlState();
    const sql = shared.client();

    await consumeImportRateLimit(new Headers(), {
      ...productionOptions,
      sql
    });
    await consumeShareRateLimit(new Headers(), {
      ...productionOptions,
      sql
    });

    expect(new Set(shared.keyHashes)).toHaveLength(3);
  });

  it("fails closed with a stable share error when identity, storage, secret, or SQL fails", async () => {
    await expect(
      consumeShareRateLimit(new Headers(), {
        ...productionOptions,
        clientAddress: undefined,
        databaseUrl: null
      })
    ).rejects.toMatchObject({
      code: "SHARE_RATE_LIMIT_UNAVAILABLE",
      status: 503
    });

    await expect(
      consumeShareRateLimit(new Headers(), {
        ...productionOptions,
        secret: "short",
        sql: vi.fn()
      })
    ).rejects.toMatchObject({ code: "SHARE_RATE_LIMIT_UNAVAILABLE" });

    await expect(
      consumeShareRateLimit(new Headers(), {
        ...productionOptions,
        sql: vi.fn().mockRejectedValue(new Error("database unavailable"))
      })
    ).rejects.toMatchObject({ code: "SHARE_RATE_LIMIT_UNAVAILABLE" });
  });

  it("still fails closed if the daily window errors after the short window is consumed", async () => {
    const consumeWindow = vi.fn()
      .mockResolvedValueOnce({
        allowed: true,
        limit: 5,
        remaining: 4,
        resetSeconds: 500,
        retryAfterSeconds: 500
      })
      .mockRejectedValueOnce(new Error("daily database failure"));

    await expect(
      consumeShareRateLimit(new Headers(), { consumeWindow })
    ).rejects.toMatchObject({ code: "SHARE_RATE_LIMIT_UNAVAILABLE" });
    expect(consumeWindow).toHaveBeenCalledTimes(2);
  });

  it("selects the lowest remaining ratio with deterministic long-window tie breaking", async () => {
    const tie = {
      allowed: true,
      remaining: 1,
      resetSeconds: 50,
      retryAfterSeconds: 50
    };
    const consumeWindow = vi.fn()
      .mockResolvedValueOnce({ ...tie, limit: 5 })
      .mockResolvedValueOnce({ ...tie, limit: 5, resetSeconds: 90, retryAfterSeconds: 90 });
    const result = await consumeShareRateLimit(new Headers(), {
      consumeWindow,
      dailyLimit: 5,
      shortLimit: 5
    });

    expect(result).toMatchObject({ limit: 5, remaining: 1, resetSeconds: 90 });
    expect(shareRateLimitHeaders(result)).toEqual({
      "RateLimit-Limit": "5",
      "RateLimit-Policy": "5;w=600, 5;w=86400",
      "RateLimit-Remaining": "1",
      "RateLimit-Reset": "90"
    });
  });

  it("uses the latest rejected reset for 429 and includes both policies", async () => {
    const consumeWindow = vi.fn()
      .mockResolvedValueOnce({
        allowed: false,
        limit: 5,
        remaining: 0,
        resetSeconds: 20,
        retryAfterSeconds: 20
      })
      .mockResolvedValueOnce({
        allowed: false,
        limit: 20,
        remaining: 0,
        resetSeconds: 300,
        retryAfterSeconds: 300
      });
    const result = await consumeShareRateLimit(new Headers(), { consumeWindow });

    expect(result).toMatchObject({
      allowed: false,
      limit: 20,
      resetSeconds: 300,
      retryAfterSeconds: 300
    });
    expect(shareRateLimitHeaders(result)).toMatchObject({
      "RateLimit-Policy": "5;w=600, 20;w=86400",
      "Retry-After": "300"
    });
  });
});
