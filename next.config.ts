import type { NextConfig } from "next";

const isPages = process.env.NEXT_PUBLIC_GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(isPages
    ? {
        output: "export",
        basePath: process.env.PAGES_BASE_PATH || "",
        trailingSlash: true,
        pageExtensions: ["tsx"],
      }
    : { cacheComponents: true, partialPrefetching: true }),
  serverExternalPackages: ["pdf-parse"],
  outputFileTracingIncludes: {
    "/api/documents/extract": ["./node_modules/@napi-rs/canvas*/**/*"],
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
