import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // Short link for sharing the PACERS post.
  async redirects() {
    return [{ source: "/pacers", destination: "/writing/pacers", permanent: true }];
  },
};

export default createMDX({})(nextConfig);
