import type { NextConfig } from 'next';

const isGhPages = process.env.GITHUB_PAGES === 'true';
const repoName = 'zangban-call-blocker';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  trailingSlash: isGhPages,
  images: {
    ...(isGhPages ? { unoptimized: true } : {}),
  },
  output: isGhPages ? 'export' : 'standalone',
  basePath: isGhPages ? `/${repoName}` : '',
  assetPrefix: isGhPages ? `/${repoName}/` : '',
  transpilePackages: ['motion'],
  webpack: (config, { dev }) => {
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
