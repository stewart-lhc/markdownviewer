import { describe, expect, it } from "vitest";
import nextConfig, { securityHeaders } from "@/next.config";

const shareRobotsDirective =
  "noindex, nofollow, noarchive, noimageindex, nosnippet";

describe("share response headers", () => {
  it("adds the complete X-Robots-Tag only to English and Chinese share readers", async () => {
    const rules = await nextConfig.headers?.();
    const xRobotsRules = (rules ?? [])
      .filter((rule) =>
        rule.headers.some(
          (header) => header.key.toLowerCase() === "x-robots-tag"
        )
      )
      .map((rule) => ({
        source: rule.source,
        value: rule.headers.find(
          (header) => header.key.toLowerCase() === "x-robots-tag"
        )?.value
      }));

    expect(xRobotsRules).toEqual([
      { source: "/share/:path*", value: shareRobotsDirective },
      { source: "/zh-CN/share/:path*", value: shareRobotsDirective }
    ]);
  });

  it("does not add X-Robots-Tag to the global landing, workspace, or API headers", async () => {
    const rules = await nextConfig.headers?.();
    const nonShareRules = (rules ?? []).filter(
      (rule) =>
        rule.source !== "/share/:path*" &&
        rule.source !== "/zh-CN/share/:path*"
    );

    expect(
      securityHeaders.some(
        (header) => header.key.toLowerCase() === "x-robots-tag"
      )
    ).toBe(false);
    expect(
      nonShareRules.some((rule) =>
        rule.headers.some(
          (header) => header.key.toLowerCase() === "x-robots-tag"
        )
      )
    ).toBe(false);
  });
});
