export type ProductEventProperties = Record<string, string | number | boolean | undefined>;

export type SuccessfulJob = "convert" | "export_html" | "export_pdf" | "save" | "share";

export const successfulJobCountStorageKey = "markdownviewer.analytics.successfulJobs.v1";

const allowedEntryPoints = new Set([
  "ai-markdown-viewer",
  "document-to-markdown-converter",
  "github-flavored-markdown-viewer",
  "home",
  "markdown-file-viewer-online",
  "markdown-math-preview",
  "mermaid-markdown-viewer",
  "readme-viewer"
]);

type ProductAnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function getEntryPoint() {
  if (typeof window === "undefined") {
    return undefined;
  }

  const entryPoint = new URLSearchParams(window.location.search).get("entry") ?? "";

  return allowedEntryPoints.has(entryPoint) ? entryPoint : undefined;
}

const reservedGtagParams = new Map<string, string>([
  ["source", "ui_source"],
  ["medium", "ui_medium"],
  ["campaign", "ui_campaign"],
  ["term", "ui_term"],
  ["content", "ui_content"]
]);

function sanitizeGtagPayload(payload: ProductEventProperties): ProductEventProperties {
  const sanitized: ProductEventProperties = {};

  for (const [key, value] of Object.entries(payload)) {
    const mappedKey = reservedGtagParams.get(key);

    if (mappedKey) {
      if (sanitized[mappedKey] === undefined && payload[mappedKey] === undefined) {
        sanitized[mappedKey] = value;
      }
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

export function trackProductEvent(eventName: string, properties: ProductEventProperties = {}) {
  if (typeof window === "undefined") {
    return;
  }

  const analyticsWindow = window as ProductAnalyticsWindow;
  const rawPayload = Object.fromEntries(
    Object.entries({
      entry_point: getEntryPoint(),
      ...properties
    }).filter(([, value]) => value !== undefined)
  );
  const payload = sanitizeGtagPayload(rawPayload);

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

  return extension ?? "unknown";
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
