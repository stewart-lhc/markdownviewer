import { describe, expect, it } from "vitest";
import nextConfig, { securityHeaders } from "@/next.config";

describe("next config", () => {
  it("allows private LAN origins for mobile dev testing", () => {
    expect(nextConfig.allowedDevOrigins).toEqual(
      expect.arrayContaining(["192.168.*.*", "10.*.*.*", "172.16.*.*", "172.31.*.*"])
    );
  });

  it("sets a CSP and anti-framing headers for every route", async () => {
    const routes = await nextConfig.headers?.();
    const headers = Object.fromEntries(securityHeaders.map((header) => [header.key, header.value]));

    expect(routes).toEqual(
      expect.arrayContaining([
        { source: "/:path*", headers: [...securityHeaders] },
        expect.objectContaining({ source: "/workspace" }),
        expect.objectContaining({ source: "/zh-CN/workspace" })
      ])
    );
    expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
  });
});
