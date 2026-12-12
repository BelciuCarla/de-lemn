import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      // The order form sends up to 6 reference photos (shrunk in the browser, max 4 MB together).
      // Default is 1 MB. Keep this under 4.5 MB: that is the request limit on Vercel.
      bodySizeLimit: "4.5mb",
    },
  },
};

export default nextConfig;
