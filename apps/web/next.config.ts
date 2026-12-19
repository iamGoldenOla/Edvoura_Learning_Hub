import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const nextConfig: NextConfig = {
  turbopack: {
    root: workspaceRoot,
  },
  outputFileTracingExcludes: {
    '**/*': [
      './public/curriculum/**',
      'public/curriculum/**',
      '../**/public/curriculum/**',
      '../../comprehension_pdf/**',
      './comprehension_pdf/**',
      './public/sounds/**',
      './public/fonts/**',
    ],
  },
  allowedDevOrigins: ['localhost', '127.0.0.1', '192.168.203.147'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/favicon.ico',
        destination: '/favicon.svg',
      },
    ];
  },
};

export default nextConfig;
