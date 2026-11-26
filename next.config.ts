import type { NextConfig } from "next";

// Static export: the whole app is client-side and keeps progress in the
// browser, so `next build` produces a plain `out/` folder you can host anywhere.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
