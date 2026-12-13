import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // The studio photos ship pre-sized (large + small copies); see src/lib/image-loader.ts
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  experimental: {
    // Photo uploads send a resized large + small copy (at most ~4.4 MB; Vercel caps requests at 4.5 MB).
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
