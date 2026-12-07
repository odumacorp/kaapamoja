import type { NextConfig } from "next";

// The GitHub Pages preview is a static export of the landing page and demo (see scripts/build-pages.mjs).
const pages = process.env.PAGES_BUILD === "true";

const nextConfig: NextConfig = {
  ...(pages ? { output: "export" as const, basePath: process.env.NEXT_PUBLIC_BASE_PATH, trailingSlash: true } : {}),
  // The preview leaves out the app, so unused app-only files cannot resolve their imports. The full build checks them.
  typescript: { ignoreBuildErrors: pages },
  images: {
    unoptimized: pages,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
