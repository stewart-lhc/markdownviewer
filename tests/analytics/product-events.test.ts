import {
  getContentSizeBucket,
  getFileSizeBucket,
  getFileType,
  getSuccessfulJobCount,
  trackProductEvent,
  trackSuccessfulJob
} from "@/lib/analytics/product-events";

describe("product analytics", () => {
  it("reduces content and files to low-cardinality metadata", () => {
    expect(getContentSizeBucket(0)).toBe("empty");
    expect(getContentSizeBucket(999)).toBe("under_1k");
    expect(getContentSizeBucket(10_000)).toBe("10k_100k");
    expect(getFileSizeBucket(99_999)).toBe("10kb_100kb");
    expect(getFileSizeBucket(12_000_000)).toBe("over_10mb");
    expect(getFileType("Private Product Plan.MDX")).toBe("mdx");
    expect(getFileType("README")).toBe("unknown");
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

  it("remaps reserved GA4 campaign parameters before sending to dataLayer and gtag", () => {
    const dataLayer: unknown[] = [];
    const gtag = vi.fn();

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

    trackProductEvent("share_reader_opened", {
      campaign: "launch",
      content: "card",
      medium: "ui",
      source: "share_reader",
      term: "docs"
    });

    const expected = {
      ui_campaign: "launch",
      ui_content: "card",
      ui_medium: "ui",
      ui_source: "share_reader",
      ui_term: "docs"
    };
    expect(dataLayer).toContainEqual({
      event: "share_reader_opened",
      ...expected
    });
    expect(gtag).toHaveBeenCalledWith("event", "share_reader_opened", expected);
  });
});
