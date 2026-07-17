import { StrictMode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import {
  CompatibilityAssetLink,
  CompatibilityLabAnalytics
} from "@/components/compatibility/compatibility-lab-analytics";

describe("compatibility lab analytics", () => {
  let dataLayer: unknown[];

  beforeEach(() => {
    dataLayer = [];
    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });
  });

  it("records one low-cardinality lab view through a StrictMode mount", () => {
    render(
      <StrictMode>
        <CompatibilityLabAnalytics />
      </StrictMode>
    );

    expect(dataLayer).toEqual([
      {
        entry_point: "compatibility-lab",
        event: "compatibility_lab_view",
        page: "compatibility-lab",
        surface: "compatibility-lab"
      }
    ]);
  });

  it("records only the asset classification when an asset link opens", () => {
    render(
      <CompatibilityAssetLink
        assetKind="raw_fixture"
        href="#fixture-private-sha"
      >
        Open the raw fixture
      </CompatibilityAssetLink>
    );

    fireEvent.click(screen.getByRole("link", { name: "Open the raw fixture" }));

    expect(dataLayer).toEqual([
      {
        asset_kind: "raw_fixture",
        entry_point: "compatibility-lab",
        event: "compatibility_asset_opened",
        page: "compatibility-lab",
        surface: "compatibility-lab"
      }
    ]);
    expect(JSON.stringify(dataLayer)).not.toMatch(/fixtures|private-sha|commit/);
  });
});
