import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['@prisma/client'],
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
      {
        source: '/api-sync/:path*',
        destination: 'http://localhost:3001/api/:path*',
      },
    ];
  },
};

export default nextConfig;
