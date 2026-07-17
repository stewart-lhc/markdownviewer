import {
  getContentSizeBucket,
  getFileSizeBucket,
  getFileType,
  getImportFailureReason,
  getSuccessfulJobCount,
  normalizeAnalyticsEntryPoint,
  trackProductEvent,
  trackSuccessfulJob
} from "@/lib/analytics/product-events";

describe("product analytics", () => {
  it("maps stable import error codes without inspecting private source details", () => {
    expect(getImportFailureReason({ code: "IMPORT_DNS_BLOCKED" })).toBe("blocked_source");
    expect(getImportFailureReason({ code: "IMPORT_TIMEOUT" })).toBe("fetch_failed");
    expect(getImportFailureReason({ code: "IMPORT_TOO_LARGE" })).toBe("too_large");
    expect(getImportFailureReason({ code: "IMPORT_HTML_REJECTED" })).toBe("unreadable");
    expect(getImportFailureReason({ code: "IMPORT_GITHUB_RATE_LIMITED" })).toBe("fetch_failed");
    expect(getImportFailureReason({ code: "IMPORT_GITHUB_BUSY" })).toBe("fetch_failed");
    expect(getImportFailureReason({ code: "IMPORT_GITHUB_README_MISSING" })).toBe("unreadable");
    expect(getImportFailureReason({ code: "IMPORT_GITHUB_README_UNSUPPORTED" })).toBe("unreadable");
    expect(getImportFailureReason({ code: "IMPORT_GITHUB_REPO_UNAVAILABLE" })).toBe("invalid_source");
  });

  it("reduces content and files to low-cardinality metadata", () => {
    expect(getContentSizeBucket(0)).toBe("empty");
    expect(getContentSizeBucket(999)).toBe("under_1k");
    expect(getContentSizeBucket(10_000)).toBe("10k_100k");
    expect(getFileSizeBucket(99_999)).toBe("10kb_100kb");
    expect(getFileSizeBucket(12_000_000)).toBe("over_10mb");
    expect(getFileType("Private Product Plan.MDX")).toBe("mdx");
    expect(getFileType("README")).toBe("unknown");
    expect(getFileType("launch-plan.private")).toBe("unknown");
  });

  it("emits a shared successful-job event contract", () => {
    const dataLayer: unknown[] = [];
    const gtag = vi.fn();

    window.history.replaceState(null, "", "/workspace?entry=markdown-math-preview");

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });
    Object.defineProperty(window, "gtag", {
      configurable: true,
      value: gtag,
      writable: true
    });

    trackSuccessfulJob("export_html", {
      content_size_bucket: "1k_10k",
      source_kind: "file-import"
    });

    expect(dataLayer).toContainEqual({
      event: "successful_job",
      job: "export_html",
      content_size_bucket: "1k_10k",
      entry_point: "markdown-math-preview",
      source_kind: "file-import"
    });
    expect(gtag).toHaveBeenCalledWith("event", "successful_job", {
      job: "export_html",
      content_size_bucket: "1k_10k",
      entry_point: "markdown-math-preview",
      source_kind: "file-import"
    });
    expect(getSuccessfulJobCount()).toBe(1);
    window.history.replaceState(null, "", "/");
  });

  it("omits undefined properties", () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    trackProductEvent("source_selected", {
      file_type: undefined,
      source_kind: "paste"
    });

    expect(dataLayer).toContainEqual({
      event: "source_selected",
      source_kind: "paste"
    });
  });

  it("drops content, URLs, file names, and share identifiers at the analytics boundary", () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });
    window.history.replaceState(null, "", "/workspace");

    trackProductEvent("activation_completed", {
      content_size_bucket: "under_1k",
      document_title: "Private launch plan",
      entry_point: "readme-viewer",
      file_name: "private-roadmap.md",
      markdown: "# Secret\n\nDo not upload this.",
      share_id: "private-share-ab12cd34",
      source: "https://example.com/private-roadmap.md",
      source_kind: "github",
      source_url: "https://github.com/acme/private/blob/main/README.md",
      surface: "workspace"
    });

    expect(dataLayer).toContainEqual({
      event: "activation_completed",
      content_size_bucket: "under_1k",
      entry_point: "readme-viewer",
      source_kind: "github",
      surface: "workspace"
    });
    expect(JSON.stringify(dataLayer)).not.toMatch(
      /Private launch plan|private-roadmap|Secret|private-share|github\.com/
    );
  });

  it("rejects high-cardinality values even when they use an allowed property name", () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });
    window.history.replaceState(null, "", "/workspace?entry=home");

    trackProductEvent("activation_completed", {
      entry_point: "https://example.com/private-entry",
      intent: "private-roadmap.md",
      job: "https://example.com/private-job",
      reason: "Failed to fetch https://example.com/private.md",
      source_kind: "https://example.com/private-source",
      surface: "private-share-ab12cd34"
    });

    expect(dataLayer).toEqual([
      {
        entry_point: "home",
        event: "activation_completed"
      }
    ]);
    expect(JSON.stringify(dataLayer)).not.toMatch(/example\.com|private|roadmap|share/);
    window.history.replaceState(null, "", "/");
  });

  it("accepts the compatibility lab entry point and only its low-cardinality asset metadata", () => {
    const dataLayer: unknown[] = [];
    const assetKinds = [
      "workspace_sample",
      "raw_fixture",
      "expected_results",
      "results_json",
      "license",
      "screenshot",
      "github_snapshot",
      "commonmark_spec"
    ] as const;

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    expect(normalizeAnalyticsEntryPoint("compatibility-lab")).toBe("compatibility-lab");

    for (const assetKind of assetKinds) {
      trackProductEvent("compatibility_asset_opened", {
        asset_kind: assetKind,
        commit: "6fdc1d1f6d6d6019e33bacf553597c09d75ae6f8",
        content: "private fixture contents",
        entry_point: "compatibility-lab",
        source_url: "https://example.com/private-fixture.md",
        surface: "compatibility-lab"
      });
    }

    trackProductEvent("compatibility_asset_opened", {
      asset_kind: "private-fixture-url",
      entry_point: "compatibility-lab",
      surface: "compatibility-lab"
    });

    expect(dataLayer).toEqual([
      ...assetKinds.map((assetKind) => ({
        asset_kind: assetKind,
        entry_point: "compatibility-lab",
        event: "compatibility_asset_opened",
        surface: "compatibility-lab"
      })),
      {
        entry_point: "compatibility-lab",
        event: "compatibility_asset_opened",
        surface: "compatibility-lab"
      }
    ]);
    expect(JSON.stringify(dataLayer)).not.toMatch(/6fdc1d1|private|example\.com|fixture-url/);
  });
});
