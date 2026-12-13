import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // The studio photos ship pre-sized (large + small copies); see src/lib/image-loader.ts
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
