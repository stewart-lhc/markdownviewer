export type ShareErrorCode =
  | "SHARE_INVALID_JSON"
  | "SHARE_CONTENT_REQUIRED"
  | "SHARE_SOURCE_CONTEXT_INVALID"
  | "SHARE_REQUEST_TOO_LARGE"
  | "SHARE_CONTENT_TOO_LARGE"
  | "SHARE_UNSUPPORTED_REQUEST_MEDIA_TYPE"
  | "SHARE_RATE_LIMITED"
  | "SHARE_RATE_LIMIT_UNAVAILABLE"
  | "SHARE_STORAGE_UNAVAILABLE";

export class ShareError extends Error {
  readonly code: ShareErrorCode;
  readonly status: number;

  constructor(code: ShareErrorCode, message: string, status: number) {
    super(message);
    this.name = "ShareError";
    this.code = code;
    this.status = status;
  }
}

export function shareError(
  code: ShareErrorCode,
  message: string,
  status: number
) {
  return new ShareError(code, message, status);
}

export function isShareError(error: unknown): error is ShareError {
  return error instanceof ShareError;
}

export function shareRateLimitUnavailableError() {
  return shareError(
    "SHARE_RATE_LIMIT_UNAVAILABLE",
    "Share creation is temporarily unavailable.",
    503
  );
}

export function shareStorageUnavailableError() {
  return shareError(
    "SHARE_STORAGE_UNAVAILABLE",
    "Share storage is temporarily unavailable.",
    503
  );
}
