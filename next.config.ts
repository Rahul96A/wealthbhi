import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'logo.clearbit.com' },
      { protocol: 'https', hostname: 's.yimg.com' },
    ],
  },
  serverExternalPackages: ['yahoo-finance2'],
};

export default nextConfig;
