import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep desktop packaging lean — do not trace release/download binaries.
  outputFileTracingExcludes: {
    "*": [
      "./Downloads/**",
      "./releases/**",
      "./content/drive-mirror/**",
      "./public/downloads/**/*.dmg",
      "./public/downloads/**/*.zip",
      "./desktop/**",
      "./scripts/**",
      "./.git/**",
    ],
  },
};

export default nextConfig;
