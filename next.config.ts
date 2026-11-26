import type { NextConfig } from "next";

// Static export: the whole app is client-side and keeps progress in the
// browser, so `next build` produces a plain `out/` folder you can host anywhere.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // GitHub Pages serves the site under /mcu-checklist/. The deploy workflow sets
  // PAGES_BASE_PATH; local dev and builds leave it empty and serve from /.
  basePath: process.env.PAGES_BASE_PATH || "",
};

export default nextConfig;
