import { readFileSync } from "node:fs";
import { join } from "node:path";

function relativeLuminance(hex: string) {
  const channels = hex
    .replace("#", "")
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    );

  if (!channels) {
    throw new Error(`Invalid color: ${hex}`);
  }

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string) {
  const light = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const dark = Math.min(relativeLuminance(foreground), relativeLuminance(background));

  return (light + 0.05) / (dark + 0.05);
}

describe("Markdown compatibility lab styles", () => {
  const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");

  it("gives the horizontal result region a visible keyboard focus treatment", () => {
    expect(css).toMatch(/\.compat-lab__table-wrap:focus-visible\s*\{/);
  });

  it("keeps the success status above AA contrast in dark landing themes", () => {
    expect(css).toContain("--compat-lab-success-dark-ink: #a8efcb;");
    expect(css).toContain("--compat-lab-success-dark-bg: #153427;");
    expect(contrastRatio("#a8efcb", "#153427")).toBeGreaterThanOrEqual(4.5);
  });
});
