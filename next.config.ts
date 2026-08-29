import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin the workspace root to this project directory so Next.js doesn't
  // crawl sibling sub-projects (e.g., ./Veriqo) when building.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
