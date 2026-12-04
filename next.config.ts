import type { NextConfig } from "next";

const NOINDEX_HEADER = {
  key: "X-Robots-Tag",
  value: "noindex, nofollow, noarchive",
};

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    dangerouslyAllowSVG: true,
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
      {
        source: "/admin/:path*",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/api/:path*",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/uploads/:path*",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/cart",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/checkout",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/order-confirmation/:path*",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/order-status/:path*",
        headers: [NOINDEX_HEADER],
      },
      {
        source: "/track-order",
        headers: [NOINDEX_HEADER],
      },
    ];
  },
};

export default nextConfig;
