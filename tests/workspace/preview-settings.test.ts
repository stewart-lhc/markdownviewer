import { describe, expect, it } from "vitest";
import {
  readerDefaultsKey,
  readPreviewSettings,
  workspacePreviewFontSizeStorageKey as size,
  workspacePreviewFontStorageKey as font,
  workspacePreviewLineHeightStorageKey as height,
  workspacePreviewMarginStorageKey as margin
} from "@/lib/workspace/preview-settings";

const formerDefaults = { [font]: "system", [size]: "15", [height]: "188", [margin]: "7" };

function load(values: Record<string, string>) {
  return readPreviewSettings((key) => values[key] ?? null);
}

describe("shared reader preferences", () => {
  it("updates the previously auto-saved defaults once", () => {
    expect(load(formerDefaults)).toEqual({ font: "reader", size: 18, height: 175, margin: 7 });
    expect(load({ ...formerDefaults, [readerDefaultsKey]: "1" }))
      .toEqual({ font: "system", size: 15, height: 188, margin: 7 });
  });

  it("keeps manually adjusted settings, including partial preferences", () => {
    expect(load({ ...formerDefaults, [height]: "165" }))
      .toEqual({ font: "system", size: 15, height: 165, margin: 7 });
    expect(load({ [font]: "mono" })).toEqual({ font: "mono", size: 18, height: 175, margin: 7 });
  });

  it("clamps stored values and falls back to the reader size for invalid input", () => {
    expect(load({ [size]: "NaN", [height]: "42", [margin]: "32" }))
      .toMatchObject({ size: 18, height: 135, margin: 7 });
  });
});
