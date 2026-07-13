import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";

describe("next config", () => {
  it("allows private LAN origins for mobile dev testing", () => {
    expect(nextConfig.allowedDevOrigins).toEqual(
      expect.arrayContaining(["192.168.*.*", "10.*.*.*", "172.16.*.*", "172.31.*.*"])
    );
  });
});
