import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfjs-dist"],
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "10.161.121.203",
    "10.52.153.203",
  ],
};

export default nextConfig;
