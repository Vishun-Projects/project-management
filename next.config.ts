import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/microsoft-token/:path*',
        destination: 'https://login.microsoftonline.com/:path*',
      },
      {
        source: '/microsoft-graph/:path*',
        destination: 'https://graph.microsoft.com/:path*',
      },
    ];
  },
};

export default nextConfig;
