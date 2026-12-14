import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // The studio photos ship pre-sized (large + small copies); see src/lib/image-loader.ts
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  async headers() {
    return [
      {
        // The studio photos never change under the same name (a replaced photo gets a new file name;
        // see prisma/photos.ts), so browsers may keep them for a year. Without this, files in public/
        // are sent with max-age=0 and browsers re-check every photo on every visit.
        source: "/photos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  experimental: {
    // Photo uploads send a resized large + small copy (at most ~4.4 MB; Vercel caps requests at 4.5 MB).
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
