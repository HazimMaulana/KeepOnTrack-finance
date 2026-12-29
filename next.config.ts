import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.DOCKER_BUILD === "true" ? "standalone" : undefined,
  serverExternalPackages: ["exceljs", "bcryptjs"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
