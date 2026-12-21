export type ImportErrorCode =
  | "IMPORT_DNS_BLOCKED"
  | "IMPORT_DNS_FAILED"
  | "IMPORT_FETCH_FAILED"
  | "IMPORT_GIST_INVALID"
  | "IMPORT_GITHUB_RATE_LIMITED"
  | "IMPORT_GITHUB_BUSY"
  | "IMPORT_GITHUB_README_MISSING"
  | "IMPORT_GITHUB_README_UNSUPPORTED"
  | "IMPORT_GITHUB_REPO_EMPTY"
  | "IMPORT_GITHUB_REPO_UNAVAILABLE"
  | "IMPORT_GITHUB_RESPONSE_INVALID"
  | "IMPORT_HTML_REJECTED"
  | "IMPORT_INVALID_JSON"
  | "IMPORT_RATE_LIMIT_UNAVAILABLE"
  | "IMPORT_RATE_LIMITED"
  | "IMPORT_REDIRECT_INVALID"
  | "IMPORT_REDIRECT_LIMIT"
  | "IMPORT_REDIRECT_LOOP"
  | "IMPORT_REQUEST_TOO_LARGE"
  | "IMPORT_SOURCE_REQUIRED"
  | "IMPORT_TIMEOUT"
  | "IMPORT_TOO_LARGE"
  | "IMPORT_UNSUPPORTED_ENCODING"
  | "IMPORT_UNSUPPORTED_MEDIA_TYPE"
  | "IMPORT_UNSUPPORTED_REQUEST_MEDIA_TYPE"
  | "IMPORT_UPSTREAM_RESPONSE"
  | "IMPORT_URL_BLOCKED";

export class ImportError extends Error {
  readonly code: ImportErrorCode;
  readonly status: number;

  constructor(code: ImportErrorCode, message: string, status: number) {
    super(message);
    this.name = "ImportError";
    this.code = code;
    this.status = status;
  }
}

export function isImportError(error: unknown): error is ImportError {
  return error instanceof ImportError;
}

export function importError(
  code: ImportErrorCode,
  message: string,
  status: number
) {
  return new ImportError(code, message, status);
}

export function normalizeImportError(error: unknown) {
  if (isImportError(error)) {
    return error;
  }

  return importError(
    "IMPORT_FETCH_FAILED",
    "Failed to fetch the requested Markdown source.",
    502
  );
}
