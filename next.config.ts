import path from 'node:path'
import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Pin the tracing root to this project. A parent-folder lockfile must not change what Vercel bundles.
  outputFileTracingRoot: path.resolve(process.cwd()),
  // Make sure Vercel bundles the preview-image fonts with the Open Graph route.
  outputFileTracingIncludes: {
    '/s/[slug]/opengraph-image': ['./src/assets/fonts/InstrumentSans-600.woff', './src/assets/fonts/InstrumentSans-700.woff'],
    '/s/[slug]/p/[productId]/opengraph-image': ['./src/assets/fonts/InstrumentSans-600.woff', './src/assets/fonts/InstrumentSans-700.woff'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        // The service worker file must always be revalidated so updates reach devices.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ]
  },
}

export default nextConfig
