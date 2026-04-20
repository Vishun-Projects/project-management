import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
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
