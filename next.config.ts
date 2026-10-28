import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets other devices on the home network (phones, tablets) load the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
