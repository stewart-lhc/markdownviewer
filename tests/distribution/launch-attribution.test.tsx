import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import {
  CompatibilityAssetLink,
  CompatibilityLabAnalytics
} from "@/components/compatibility/compatibility-lab-analytics";
import { HeroImportActions } from "@/components/landing/hero-import-actions";
import {
  normalizeAnalyticsEntryPoint,
  resolveAnalyticsEntryPoint,
  trackProductEvent,
  trackSuccessfulJob
} from "@/lib/analytics/product-events";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";

describe("developer launch attribution", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: [],
      writable: true
    });
  });

  it("accepts only fixed launch entries and rejects high-cardinality variants", () => {
    for (const entryPoint of [
      "awesome-list",
      "show-hn",
      "reddit",
      "uneed",
      "product-hunt"
    ]) {
      expect(normalizeAnalyticsEntryPoint(entryPoint)).toBe(entryPoint);
    }

    for (const entryPoint of [
      "r/opensource",
      "reddit-r-opensource",
      "show-hn-45123456",
      "https://news.ycombinator.com/item?id=45123456"
    ]) {
      expect(normalizeAnalyticsEntryPoint(entryPoint)).toBeUndefined();
    }
  });

  it("prefers a valid launch query entry while keeping the actual page separate", () => {
    const dataLayer = window.dataLayer as unknown[];
    window.history.replaceState(null, "", "/?entry=show-hn");

    expect(resolveAnalyticsEntryPoint("home")).toBe("show-hn");
    trackProductEvent("landing_view", {
      entry_point: "home",
      page: "home",
      surface: "home"
    });

    expect(dataLayer).toEqual([
      {
        entry_point: "show-hn",
        event: "landing_view",
        page: "home",
        surface: "home"
      }
    ]);
  });

  it("falls back from unknown query values and carries every fixed launch entry into value events", () => {
    const dataLayer = window.dataLayer as unknown[];

    window.history.replaceState(null, "", "/?entry=show-hn-private-post-42");
    expect(resolveAnalyticsEntryPoint("home")).toBe("home");

    for (const entryPoint of [
      "awesome-list",
      "show-hn",
      "reddit",
      "uneed",
      "product-hunt"
    ]) {
      window.history.replaceState(null, "", `/workspace?entry=${entryPoint}`);
      trackSuccessfulJob("save", { source_kind: "file-import" });
      expect(dataLayer.at(-1)).toEqual({
        entry_point: entryPoint,
        event: "successful_job",
        job: "save",
        source_kind: "file-import"
      });
    }
  });

  it("carries a Show HN entry through the Compatibility Lab and its workspace link", async () => {
    const dataLayer = window.dataLayer as unknown[];
    window.history.replaceState(
      null,
      "",
      "/compatibility/markdown-rendering?entry=show-hn"
    );

    render(
      <>
        <CompatibilityLabAnalytics />
        <CompatibilityAssetLink
          assetKind="workspace_sample"
          href="/workspace?sample=compatibility-v1&entry=compatibility-lab"
        >
          Run fixture
        </CompatibilityAssetLink>
      </>
    );

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Run fixture" })).toHaveAttribute(
        "href",
        "/workspace?sample=compatibility-v1&entry=show-hn"
      );
    });

    fireEvent.click(screen.getByRole("link", { name: "Run fixture" }));
    expect(dataLayer).toContainEqual({
      entry_point: "show-hn",
      event: "compatibility_lab_view",
      page: "compatibility-lab",
      surface: "compatibility-lab"
    });
    expect(dataLayer).toContainEqual({
      asset_kind: "workspace_sample",
      entry_point: "show-hn",
      event: "compatibility_asset_opened",
      page: "compatibility-lab",
      surface: "compatibility-lab"
    });
  });

  it("carries a launch entry through homepage actions and pending imports without channel detail", async () => {
    const file = new File(["# Launch fixture"], "private-launch.md", {
      type: "text/markdown"
    });

    Object.defineProperty(file, "text", {
      configurable: true,
      value: vi.fn().mockResolvedValue("# Launch fixture")
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn().mockResolvedValue("# Pasted launch fixture") }
    });
    window.history.replaceState(null, "", "/?entry=product-hunt");
    render(<HeroImportActions locale="en" />);

    await waitFor(() => {
      expect(screen.getByRole("link", { name: /open sample/i })).toHaveAttribute(
        "href",
        "/workspace?sample=starter&entry=product-hunt"
      );
    });
    expect(document.querySelector('input[name="entry"]')).toHaveValue("product-hunt");

    fireEvent.click(screen.getByRole("button", { name: /^file$/i }));
    expect(window.dataLayer).toContainEqual({
      entry_point: "product-hunt",
      event: "source_selected",
      locale: "en",
      source_kind: "file-import",
      surface: "home"
    });

    fireEvent.change(screen.getByLabelText(/upload markdown/i), {
      target: { files: [file] }
    });
    await waitFor(() => {
      expect(
        JSON.parse(window.localStorage.getItem(pendingWorkspaceImportKey) ?? "{}")
      ).toEqual(expect.objectContaining({ entryPoint: "product-hunt" }));
    });

    fireEvent.click(screen.getByRole("button", { name: /^paste$/i }));
    await waitFor(() => {
      expect(
        JSON.parse(window.localStorage.getItem(pendingWorkspaceImportKey) ?? "{}")
      ).toEqual(
        expect.objectContaining({
          entryPoint: "product-hunt",
          sourceKind: "paste"
        })
      );
    });
    expect(JSON.stringify(window.dataLayer)).not.toMatch(/opensource|post|item\?id|https?:\/\//);
  });
});
