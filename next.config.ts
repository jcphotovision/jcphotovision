import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Unsplash demo images are resized by their CDN; see src/lib/image-loader.ts
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
