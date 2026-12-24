import type { NextConfig } from "next";

const privateLanDevOrigins = [
  "192.168.*.*",
  "10.*.*.*",
  ...Array.from({ length: 16 }, (_, index) => `172.${16 + index}.*.*`)
];

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com https://a7s.ai",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://*.google-analytics.com https://cloudflareinsights.com https://a7s.ai",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "upgrade-insecure-requests"
].join("; ");

export const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()"
  }
] as const;

const shareRobotsHeaders = [
  {
    key: "X-Robots-Tag",
    value: "noindex, nofollow, noarchive, noimageindex, nosnippet"
  }
] as const;

const nextConfig: NextConfig = {
  allowedDevOrigins: privateLanDevOrigins,
  async redirects() {
    return [
      {
        source: "/zh",
        destination: "/zh-CN",
        permanent: true
      },
      {
        source: "/zh/:path*",
        destination: "/zh-CN/:path*",
        permanent: true
      }
    ];
  },
  async headers() {
    return [
      {
        source: "/workspace",
        missing: ["source", "share", "sample", "intent", "import"].map((key) => ({ type: "query" as const, key })),
        headers: [
          {
            key: "Link",
            value: "</sample-markdown-preview.svg>; rel=preload; as=image; type=image/svg+xml, </sample-linked-thumbnail.svg>; rel=preload; as=image; type=image/svg+xml"
          }
        ]
      },
      {
        source: "/zh-CN/workspace",
        missing: ["source", "share", "sample", "intent", "import"].map((key) => ({ type: "query" as const, key })),
        headers: [
          {
            key: "Link",
            value: "</sample-markdown-preview.svg>; rel=preload; as=image; type=image/svg+xml, </sample-linked-thumbnail.svg>; rel=preload; as=image; type=image/svg+xml"
          }
        ]
      },
      {
        source: "/share/:path*",
        headers: [...shareRobotsHeaders]
      },
      {
        source: "/zh-CN/share/:path*",
        headers: [...shareRobotsHeaders]
      },
      {
        source: "/_next/static/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }]
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }]
      },
      {
        source: "/:path*",
        headers: [...securityHeaders]
      }
    ];
  },
  reactStrictMode: true,
  turbopack: {
    root: process.cwd()
  }
};

export default nextConfig;
