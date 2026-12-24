import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  consumeImportRateLimit,
  getTrustedImportClientAddress
} from "@/lib/server/import-rate-limit";

function createSharedSqlState() {
  let requestCount = 0;
  const keyHashes: string[] = [];
  const statements: string[] = [];

  function client() {
    return vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const statement = strings.join("?");
      statements.push(statement);

      if (statement.includes("INSERT INTO import_rate_limits")) {
        requestCount = Math.min(requestCount + 1, 2);
        const keyHash = values.find(
          (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value)
        );
        keyHashes.push(String(keyHash));
        return [{ request_count: requestCount, reset_seconds: 50 }];
      }

      return [];
    });
  }

  return { client, keyHashes, statements };
}

describe("persistent import rate limiter", () => {
  it("trusts only Vercel's overwritten client header in production", () => {
    const headers = new Headers({
      "x-forwarded-for": "127.0.0.1",
      "x-vercel-forwarded-for": "203.0.113.18"
    });

    expect(
      getTrustedImportClientAddress(headers, {
        isProduction: true,
        isVercel: true
      })
    ).toBe("203.0.113.18");
    expect(
      getTrustedImportClientAddress(
        new Headers({ "x-forwarded-for": "203.0.113.18" }),
        { isProduction: true, isVercel: true }
      )
    ).toBeNull();
  });

  it("shares an atomic fixed-window count across independent SQL clients", async () => {
    const shared = createSharedSqlState();
    const common = {
      clientAddress: "203.0.113.18",
      databaseUrl: "postgresql://import-test",
      isProduction: true,
      isVercel: true,
      limit: 1,
      now: new Date("2026-07-16T08:00:10.000Z"),
      secret: "a-secure-import-rate-limit-secret-1234",
      windowSeconds: 60
    } as const;

    const first = await consumeImportRateLimit(new Headers(), {
      ...common,
      sql: shared.client()
    });
    const second = await consumeImportRateLimit(new Headers(), {
      ...common,
      sql: shared.client()
    });

    expect(first).toMatchObject({ allowed: true, remaining: 0 });
    expect(second).toMatchObject({ allowed: false, remaining: 0 });
    expect(first.resetSeconds).toBe(50);
    expect(shared.keyHashes).toHaveLength(2);
    expect(shared.keyHashes[0]).toBe(shared.keyHashes[1]);
    expect(shared.keyHashes[0]).not.toContain("203.0.113.18");
    const upserts = shared.statements.filter((statement) =>
      statement.includes("INSERT INTO import_rate_limits")
    );
    expect(upserts).toHaveLength(2);
    expect(upserts.every((statement) => statement.includes("ON CONFLICT"))).toBe(true);
    expect(upserts.every((statement) => statement.includes("LEAST"))).toBe(true);
  });

  it("preserves the legacy default hash while isolating explicit namespaces", async () => {
    const shared = createSharedSqlState();
    const common = {
      clientAddress: "203.0.113.18",
      databaseUrl: "postgresql://import-test",
      isProduction: true,
      isVercel: true,
      limit: 20,
      secret: "a-secure-import-rate-limit-secret-1234",
      sql: shared.client(),
      windowSeconds: 60
    } as const;

    await consumeImportRateLimit(new Headers(), common);
    await consumeImportRateLimit(new Headers(), {
      ...common,
      keyNamespace: "share:create:10m"
    });

    expect(shared.keyHashes[0]).toBe(
      createHmac("sha256", common.secret)
        .update(common.clientAddress)
        .digest("hex")
    );
    expect(shared.keyHashes[1]).toBe(
      createHmac("sha256", common.secret)
        .update(`share:create:10m\0${common.clientAddress}`)
        .digest("hex")
    );
    expect(shared.keyHashes[1]).not.toBe(shared.keyHashes[0]);
  });

  it("aggregates equivalent IPv6 privacy addresses to one /64 identity", async () => {
    const shared = createSharedSqlState();
    const common = {
      databaseUrl: "postgresql://import-test",
      isProduction: true,
      isVercel: true,
      limit: 1,
      now: new Date("2026-07-16T08:00:10.000Z"),
      secret: "a-secure-import-rate-limit-secret-1234",
      sql: shared.client()
    } as const;

    await consumeImportRateLimit(new Headers(), {
      ...common,
      clientAddress: "2606:4700:0000:0000:1111:2222:3333:4444"
    });
    const second = await consumeImportRateLimit(new Headers(), {
      ...common,
      clientAddress: "2606:4700::aaaa:bbbb:cccc:dddd"
    });

    expect(second.allowed).toBe(false);
    expect(shared.keyHashes[0]).toBe(shared.keyHashes[1]);
  });

  it("fails closed in production when storage, secret, identity, or SQL is unavailable", async () => {
    const secureSecret = "a-secure-import-rate-limit-secret-1234";

    await expect(
      consumeImportRateLimit(new Headers(), {
        clientAddress: "203.0.113.18",
        databaseUrl: null,
        isProduction: true,
        isVercel: true,
        secret: secureSecret
      })
    ).rejects.toMatchObject({ code: "IMPORT_RATE_LIMIT_UNAVAILABLE", status: 503 });

    await expect(
      consumeImportRateLimit(new Headers(), {
        clientAddress: "203.0.113.18",
        databaseUrl: "postgresql://import-test",
        isProduction: true,
        isVercel: true,
        secret: "short",
        sql: vi.fn()
      })
    ).rejects.toMatchObject({ code: "IMPORT_RATE_LIMIT_UNAVAILABLE", status: 503 });

    await expect(
      consumeImportRateLimit(new Headers(), {
        databaseUrl: "postgresql://import-test",
        isProduction: true,
        isVercel: true,
        secret: secureSecret,
        sql: vi.fn()
      })
    ).rejects.toMatchObject({ code: "IMPORT_RATE_LIMIT_UNAVAILABLE", status: 503 });

    await expect(
      consumeImportRateLimit(new Headers(), {
        clientAddress: "203.0.113.18",
        databaseUrl: "postgresql://import-test",
        isProduction: true,
        isVercel: true,
        secret: secureSecret,
        sql: vi.fn().mockRejectedValue(new Error("database unavailable"))
      })
    ).rejects.toMatchObject({ code: "IMPORT_RATE_LIMIT_UNAVAILABLE", status: 503 });
  });
});
