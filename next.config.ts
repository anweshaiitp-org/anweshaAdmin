import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pages opened a moment ago open again without asking the server
  experimental: { staleTimes: { dynamic: 120, static: 300 } },
  async redirects() {
    return [
      { source: "/users/:userId", destination: "/admin/users/:userId", permanent: false },
      { source: "/admin/events/create", destination: "/admin/events/add", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
