import type { NextConfig } from "next";

// Phone photos are several megabytes. Routing them through the image
// optimiser is the difference between a board that loads on cellular and one
// that doesn't, so the Supabase storage host has to be allow-listed.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

// Whether the storage host is on a private address. Only ever true when the
// app is pointed at a local stand-in during development.
const localStorage = supabaseHost === "localhost" || supabaseHost === "127.0.0.1";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The old tab paths, kept alive for bookmarks and anything already installed
  // to a home screen. Query strings ride along, so /today?on=… still lands.
  // A service worker must never be served stale, or a fix to it cannot reach
  // an installed app.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The board that used to live here is Today now.
      { source: "/board", destination: "/today", permanent: false },
      { source: "/evidence", destination: "/wins", permanent: false },
      { source: "/parked", destination: "/dreams#parked", permanent: false },
      // The passcode screen is gone; anything still pointing at it goes home.
      { source: "/unlock", destination: "/", permanent: false },
    ];
  },
  // The lock-screen picture reads its typeface from disk at request time,
  // which the build cannot see on its own.
  outputFileTracingIncludes: {
    "/lock-screen": ["./assets/fonts/*.ttf"],
  },
  experimental: {
    // Photos are shrunk in the browser before they are sent, so this is a
    // safety net rather than the mechanism. Kept under Vercel's own ~4.5MB
    // request cap, which no config here can raise.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: supabaseHost
      ? [
          {
            protocol: localStorage ? "http" : "https",
            hostname: supabaseHost,
            pathname: "/storage/v1/object/sign/**",
          },
        ]
      : [],
    dangerouslyAllowLocalIP: localStorage && process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
