export type ProductEventProperties = Record<string, string | number | boolean | undefined>;

export type AnalyticsEntryPoint =
  | "ai-markdown-viewer"
  | "awesome-list"
  | "compatibility-lab"
  | "document-to-markdown-converter"
  | "github-flavored-markdown-viewer"
  | "home"
  | "markdown-file-viewer-online"
  | "markdown-math-preview"
  | "mermaid-markdown-viewer"
  | "product-hunt"
  | "reddit"
  | "readme-viewer"
  | "show-hn"
  | "uneed";

export type CompatibilityAssetKind =
  | "workspace_sample"
  | "raw_fixture"
  | "expected_results"
  | "results_json"
  | "license"
  | "screenshot"
  | "github_snapshot"
  | "commonmark_spec";

export type AnalyticsSourceKind =
  | "converted-file"
  | "draft"
  | "file-import"
  | "folder-file"
  | "gist"
  | "github"
  | "intent"
  | "paste"
  | "remote-url"
  | "sample"
  | "share"
  | "starter";

export type ImportFailureReason =
  | "blocked_source"
  | "fetch_failed"
  | "invalid_source"
  | "too_large"
  | "unreadable"
  | "unknown";

export type InitialWorkspaceAnalyticsContext = {
  entryPoint?: AnalyticsEntryPoint;
  importFailureReason?: ImportFailureReason;
  importOutcome?: "failure" | "success";
  sourceKind: AnalyticsSourceKind;
};

const analyticsSourceKinds = new Set<AnalyticsSourceKind>([
  "converted-file",
  "draft",
  "file-import",
  "folder-file",
  "gist",
  "github",
  "intent",
  "paste",
  "remote-url",
  "sample",
  "share",
  "starter"
]);

const importFailureReasons = new Set<ImportFailureReason>([
  "blocked_source",
  "fetch_failed",
  "invalid_source",
  "too_large",
  "unreadable",
  "unknown"
]);

export function normalizeAnalyticsSourceKind(value: unknown) {
  return typeof value === "string" && analyticsSourceKinds.has(value as AnalyticsSourceKind)
    ? (value as AnalyticsSourceKind)
    : undefined;
}

export type SuccessfulJob = "convert" | "export_html" | "export_pdf" | "save" | "share";

export const successfulJobCountStorageKey = "markdownviewer.analytics.successfulJobs.v1";

const allowedEntryPoints = new Set<AnalyticsEntryPoint>([
  "ai-markdown-viewer",
  "awesome-list",
  "compatibility-lab",
  "document-to-markdown-converter",
  "github-flavored-markdown-viewer",
  "home",
  "markdown-file-viewer-online",
  "markdown-math-preview",
  "mermaid-markdown-viewer",
  "product-hunt",
  "reddit",
  "readme-viewer",
  "show-hn",
  "uneed"
]);

const allowedAnalyticsPages = new Set([
  "ai-markdown-viewer",
  "compatibility-lab",
  "document-to-markdown-converter",
  "github-flavored-markdown-viewer",
  "home",
  "markdown-file-viewer-online",
  "markdown-math-preview",
  "mermaid-markdown-viewer",
  "readme-viewer"
]);

export function normalizeAnalyticsEntryPoint(value: string | undefined) {
  return value && allowedEntryPoints.has(value as AnalyticsEntryPoint)
    ? (value as AnalyticsEntryPoint)
    : undefined;
}

export function resolveAnalyticsEntryPoint(fallback?: AnalyticsEntryPoint) {
  if (typeof window === "undefined") {
    return fallback;
  }

  const queryEntryPoint = new URLSearchParams(window.location.search).get("entry") ?? "";

  return normalizeAnalyticsEntryPoint(queryEntryPoint) ?? fallback;
}

export function getImportFailureReason(error: unknown): ImportFailureReason {
  const code = error && typeof error === "object" && "code" in error
    ? (error as { code?: unknown }).code
    : undefined;
  const reasonByCode: Record<string, ImportFailureReason> = {
    IMPORT_DNS_BLOCKED: "blocked_source",
    IMPORT_DNS_FAILED: "fetch_failed",
    IMPORT_FETCH_FAILED: "fetch_failed",
    IMPORT_GIST_INVALID: "unreadable",
    IMPORT_GITHUB_BUSY: "fetch_failed",
    IMPORT_GITHUB_RATE_LIMITED: "fetch_failed",
    IMPORT_GITHUB_README_MISSING: "unreadable",
    IMPORT_GITHUB_README_UNSUPPORTED: "unreadable",
    IMPORT_GITHUB_REPO_EMPTY: "unreadable",
    IMPORT_GITHUB_REPO_UNAVAILABLE: "invalid_source",
    IMPORT_GITHUB_RESPONSE_INVALID: "unreadable",
    IMPORT_HTML_REJECTED: "unreadable",
    IMPORT_INVALID_JSON: "invalid_source",
    IMPORT_RATE_LIMIT_UNAVAILABLE: "fetch_failed",
    IMPORT_RATE_LIMITED: "fetch_failed",
    IMPORT_REDIRECT_INVALID: "fetch_failed",
    IMPORT_REDIRECT_LIMIT: "fetch_failed",
    IMPORT_REDIRECT_LOOP: "fetch_failed",
    IMPORT_REQUEST_TOO_LARGE: "too_large",
    IMPORT_SOURCE_REQUIRED: "invalid_source",
    IMPORT_TIMEOUT: "fetch_failed",
    IMPORT_TOO_LARGE: "too_large",
    IMPORT_UNSUPPORTED_ENCODING: "unreadable",
    IMPORT_UNSUPPORTED_MEDIA_TYPE: "unreadable",
    IMPORT_UNSUPPORTED_REQUEST_MEDIA_TYPE: "invalid_source",
    IMPORT_UPSTREAM_RESPONSE: "fetch_failed",
    IMPORT_URL_BLOCKED: "blocked_source"
  };

  if (typeof code === "string" && reasonByCode[code]) {
    return reasonByCode[code];
  }

  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (message.includes("public http")) {
    return "blocked_source";
  }

  if (message.includes("too large")) {
    return "too_large";
  }

  if (message.includes("did not contain readable")) {
    return "unreadable";
  }

  if (message.includes("could not parse") || message.includes("could not resolve")) {
    return "invalid_source";
  }

  if (message.includes("failed to fetch") || message.includes("failed to import")) {
    return "fetch_failed";
  }

  return "unknown";
}

type ProductAnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const allowedProductEventPropertyKeys = new Set([
  "asset_kind",
  "content_size_bucket",
  "email_sent",
  "entry_point",
  "feature",
  "file_size_bucket",
  "file_type",
  "interest",
  "intent",
  "job",
  "locale",
  "outcome",
  "page",
  "platform",
  "product_area",
  "reason",
  "share_action",
  "source",
  "source_kind",
  "surface"
]);
const allowedAnalyticsSources = new Set(["pricing", "share_reader", "share_success"]);
const allowedCompatibilityAssetKinds = new Set<CompatibilityAssetKind>([
  "workspace_sample",
  "raw_fixture",
  "expected_results",
  "results_json",
  "license",
  "screenshot",
  "github_snapshot",
  "commonmark_spec"
]);
const allowedContentSizeBuckets = new Set([
  "empty",
  "under_1k",
  "1k_10k",
  "10k_100k",
  "100k_500k",
  "over_500k"
]);
const allowedFileSizeBuckets = new Set([
  "under_10kb",
  "10kb_100kb",
  "100kb_1mb",
  "1mb_10mb",
  "over_10mb"
]);
const allowedFileTypes = new Set([
  "csv",
  "docx",
  "htm",
  "html",
  "json",
  "markdown",
  "md",
  "mdown",
  "mdx",
  "mkd",
  "pdf",
  "pptx",
  "txt",
  "xls",
  "xlsx",
  "xml"
]);
const allowedFeatures = new Set(["password", "expiration", "noindex", "custom_slug"]);
const allowedInterests = new Set(["share_pro", "converter_api"]);
const allowedIntents = new Set([
  "pricing_card",
  "password",
  "expiration",
  "noindex",
  "custom_slug"
]);
const allowedJobs = new Set<string>(["convert", "export_html", "export_pdf", "save", "share"]);
const allowedLocales = new Set(["en", "zh-CN"]);
const allowedOutcomes = new Set(["accepted", "dismissed"]);
const allowedProductAreas = new Set(["share"]);
const allowedShareActions = new Set(["open", "copy", "template"]);
const allowedSurfaces = new Set(["compatibility-lab", "home", "seo-landing", "workspace"]);

function normalizeProductEventProperty(key: string, value: string | number | boolean) {
  if (key === "entry_point") {
    return typeof value === "string" ? normalizeAnalyticsEntryPoint(value) : undefined;
  }

  if (key === "page") {
    return typeof value === "string" && allowedAnalyticsPages.has(value)
      ? value
      : undefined;
  }

  if (key === "source_kind") {
    return normalizeAnalyticsSourceKind(value);
  }

  if (key === "reason") {
    return typeof value === "string" && importFailureReasons.has(value as ImportFailureReason)
      ? value
      : undefined;
  }

  const allowedValuesByKey: Record<string, Set<string>> = {
    asset_kind: allowedCompatibilityAssetKinds,
    content_size_bucket: allowedContentSizeBuckets,
    feature: allowedFeatures,
    file_size_bucket: allowedFileSizeBuckets,
    interest: allowedInterests,
    intent: allowedIntents,
    job: allowedJobs,
    locale: allowedLocales,
    outcome: allowedOutcomes,
    product_area: allowedProductAreas,
    share_action: allowedShareActions,
    source: allowedAnalyticsSources,
    surface: allowedSurfaces
  };
  const allowedValues = allowedValuesByKey[key];

  if (allowedValues) {
    return typeof value === "string" && allowedValues.has(value) ? value : undefined;
  }

  if (key === "email_sent") {
    return typeof value === "boolean" ? value : undefined;
  }

  if (key === "file_type") {
    return typeof value === "string" && (value === "unknown" || allowedFileTypes.has(value))
      ? value
      : undefined;
  }

  if (key === "platform") {
    return typeof value === "string" && /^[a-z0-9_-]{1,32}$/i.test(value)
      ? value
      : undefined;
  }

  return undefined;
}

function sanitizeProductEventProperties(properties: ProductEventProperties) {
  return Object.fromEntries(
    Object.entries(properties).flatMap(([key, value]) => {
      if (!allowedProductEventPropertyKeys.has(key) || value === undefined) {
        return [];
      }

      const normalized = normalizeProductEventProperty(key, value);

      return normalized === undefined ? [] : [[key, normalized]];
    })
  );
}

export function trackProductEvent(eventName: string, properties: ProductEventProperties = {}) {
  if (typeof window === "undefined") {
    return;
  }

  const analyticsWindow = window as ProductAnalyticsWindow;
  const explicitEntryPoint =
    typeof properties.entry_point === "string"
      ? normalizeAnalyticsEntryPoint(properties.entry_point)
      : undefined;
  const payload = sanitizeProductEventProperties({
    ...properties,
    entry_point: resolveAnalyticsEntryPoint(explicitEntryPoint)
  });

  analyticsWindow.dataLayer = analyticsWindow.dataLayer ?? [];
  analyticsWindow.dataLayer.push({
    event: eventName,
    ...payload
  });

  analyticsWindow.gtag?.("event", eventName, payload);
}

export function getContentSizeBucket(characterCount: number) {
  if (characterCount <= 0) {
    return "empty";
  }

  if (characterCount < 1_000) {
    return "under_1k";
  }

  if (characterCount < 10_000) {
    return "1k_10k";
  }

  if (characterCount < 100_000) {
    return "10k_100k";
  }

  if (characterCount < 500_000) {
    return "100k_500k";
  }

  return "over_500k";
}

export function getFileSizeBucket(byteCount: number) {
  if (byteCount < 10_000) {
    return "under_10kb";
  }

  if (byteCount < 100_000) {
    return "10kb_100kb";
  }

  if (byteCount < 1_000_000) {
    return "100kb_1mb";
  }

  if (byteCount < 10_000_000) {
    return "1mb_10mb";
  }

  return "over_10mb";
}

export function getFileType(fileName: string) {
  const extension = fileName.toLowerCase().match(/\.([a-z0-9]{1,12})$/)?.[1];

  return extension && allowedFileTypes.has(extension) ? extension : "unknown";
}

export function getSuccessfulJobCount() {
  if (typeof window === "undefined") {
    return 0;
  }

  const value = Number.parseInt(window.localStorage.getItem(successfulJobCountStorageKey) ?? "0", 10);

  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function trackSuccessfulJob(job: SuccessfulJob, properties: ProductEventProperties = {}) {
  if (typeof window !== "undefined") {
    const nextCount = Math.min(getSuccessfulJobCount() + 1, 99);
    window.localStorage.setItem(successfulJobCountStorageKey, String(nextCount));
  }

  trackProductEvent("successful_job", {
    job,
    ...properties
  });
}
