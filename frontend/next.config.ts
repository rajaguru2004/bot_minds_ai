import type { NextConfig } from "next";

// Plain client-rendered pages that call the NestJS API; no server caching features needed.
const nextConfig: NextConfig = {
  devIndicators: false, // keeps demo screens and screenshots clean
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
