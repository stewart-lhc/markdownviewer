import {
  consumeImportRateLimit,
  type HeaderReader,
  type ImportRateLimitOptions,
  type ImportRateLimitResult
} from "@/lib/server/import-rate-limit";
import { shareRateLimitUnavailableError } from "@/lib/server/share-errors";

export const shareShortRateLimit = 5;
export const shareShortRateLimitWindowSeconds = 10 * 60;
export const shareDailyRateLimit = 20;
export const shareDailyRateLimitWindowSeconds = 24 * 60 * 60;

type ConsumeWindow = typeof consumeImportRateLimit;

export type ShareRateLimitOptions = Omit<
  ImportRateLimitOptions,
  "keyNamespace" | "limit" | "windowSeconds"
> & {
  consumeWindow?: ConsumeWindow;
  dailyLimit?: number;
  shortLimit?: number;
};

export type ShareRateLimitResult = ImportRateLimitResult & {
  policy: string;
};

type WindowResult = ImportRateLimitResult & {
  order: number;
  windowSeconds: number;
};

function compareAllowedWindows(left: WindowResult, right: WindowResult) {
  const ratioComparison = left.remaining * right.limit - right.remaining * left.limit;

  if (ratioComparison !== 0) {
    return ratioComparison;
  }

  if (left.resetSeconds !== right.resetSeconds) {
    return right.resetSeconds - left.resetSeconds;
  }

  if (left.windowSeconds !== right.windowSeconds) {
    return right.windowSeconds - left.windowSeconds;
  }

  return left.order - right.order;
}

function compareRejectedWindows(left: WindowResult, right: WindowResult) {
  if (left.retryAfterSeconds !== right.retryAfterSeconds) {
    return right.retryAfterSeconds - left.retryAfterSeconds;
  }

  if (left.resetSeconds !== right.resetSeconds) {
    return right.resetSeconds - left.resetSeconds;
  }

  if (left.windowSeconds !== right.windowSeconds) {
    return right.windowSeconds - left.windowSeconds;
  }

  return left.order - right.order;
}

export async function consumeShareRateLimit(
  headers: HeaderReader,
  options: ShareRateLimitOptions = {}
): Promise<ShareRateLimitResult> {
  const {
    consumeWindow = consumeImportRateLimit,
    dailyLimit = shareDailyRateLimit,
    shortLimit = shareShortRateLimit,
    ...sharedOptions
  } = options;
  const policy = `${shortLimit};w=${shareShortRateLimitWindowSeconds}, ${dailyLimit};w=${shareDailyRateLimitWindowSeconds}`;

  try {
    const short = await consumeWindow(headers, {
      ...sharedOptions,
      keyNamespace: "share:create:10m",
      limit: shortLimit,
      windowSeconds: shareShortRateLimitWindowSeconds
    });
    const daily = await consumeWindow(headers, {
      ...sharedOptions,
      keyNamespace: "share:create:24h",
      limit: dailyLimit,
      windowSeconds: shareDailyRateLimitWindowSeconds
    });
    const windows: WindowResult[] = [
      {
        ...short,
        order: 0,
        windowSeconds: shareShortRateLimitWindowSeconds
      },
      {
        ...daily,
        order: 1,
        windowSeconds: shareDailyRateLimitWindowSeconds
      }
    ];
    const rejected = windows.filter((window) => !window.allowed);
    const governing = rejected.length > 0
      ? rejected.sort(compareRejectedWindows)[0]
      : windows.sort(compareAllowedWindows)[0];

    return {
      allowed: rejected.length === 0,
      limit: governing.limit,
      policy,
      remaining: governing.remaining,
      resetSeconds: governing.resetSeconds,
      retryAfterSeconds: governing.retryAfterSeconds
    };
  } catch {
    throw shareRateLimitUnavailableError();
  }
}

export function shareRateLimitHeaders(result: ShareRateLimitResult) {
  return {
    "RateLimit-Limit": String(result.limit),
    "RateLimit-Policy": result.policy,
    "RateLimit-Remaining": String(result.remaining),
    "RateLimit-Reset": String(result.resetSeconds),
    ...(result.allowed ? {} : { "Retry-After": String(result.retryAfterSeconds) })
  };
}
