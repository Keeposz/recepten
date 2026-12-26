import type { NextConfig } from 'next'

import { THUMBNAIL_WIDTHS } from './src/lib/image-url'

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['better-sqlite3'],
  experimental: {
    serverActions: {
      bodySizeLimit: '15mb',
    },
  },
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    imageSizes: THUMBNAIL_WIDTHS.slice(0, 1),
    deviceSizes: THUMBNAIL_WIDTHS.slice(1),
  },
}

export default nextConfig
