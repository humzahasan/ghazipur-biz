import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // Short link for sharing the PACERS post.
  async redirects() {
    return [
      { source: "/pacers", destination: "/writing/pacers", permanent: true },
      // The freelance page was removed; send old links to About.
      { source: "/work-with-me", destination: "/about", permanent: true },
    ];
  },
};

export default createMDX({})(nextConfig);
