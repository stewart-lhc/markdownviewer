import type { NextConfig } from "next";

const privateLanDevOrigins = [
  "192.168.*.*",
  "10.*.*.*",
  ...Array.from({ length: 16 }, (_, index) => `172.${16 + index}.*.*`)
];

const nextConfig: NextConfig = {
  allowedDevOrigins: privateLanDevOrigins,
  reactStrictMode: true,
  turbopack: {
    root: process.cwd()
  }
};

export default nextConfig;
