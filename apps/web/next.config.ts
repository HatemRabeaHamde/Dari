import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

// MapLibre loads its tile worker from a separate file the bundler can't resolve: copy it into public/
// whenever Next starts (dev and build); MapSplit points MapLibre at it with setWorkerUrl().
{
  const dist = path.join(process.cwd(), "node_modules", "maplibre-gl", "dist"); // a direct dependency, linked here by pnpm
  const out = path.join(process.cwd(), "public", "maplibre");
  mkdirSync(out, { recursive: true });
  copyFileSync(path.join(dist, "maplibre-gl-worker.mjs"), path.join(out, "maplibre-gl-worker.mjs"));
}

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../../"),
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
  transpilePackages: ["@dari/shared"],
  // Listing photos: the API's local disk in development, the R2 public domain in production.
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "4000", pathname: "/api/files/**" },
      { protocol: "https", hostname: "**.r2.dev" },
      ...(process.env.PHOTOS_HOST ? [{ protocol: "https" as const, hostname: process.env.PHOTOS_HOST }] : []),
    ],
  },
  // Browser code calls same-origin /api/*. In production Caddy routes /api to the API before Next;
  // in development this rewrite forwards it, so no CORS is needed anywhere.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_INTERNAL_URL ?? "http://localhost:4000/api"}/:path*` }];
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

export default withNextIntl(nextConfig);
