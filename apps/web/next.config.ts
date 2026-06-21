import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Strict mode catches effects that run twice in development
  reactStrictMode: true,

  // Disable x-powered-by header
  poweredByHeader: false,

  // Transpile monorepo workspace packages
  transpilePackages: ['@athleteos/types'],

  // Content Security Policy and security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=()',
          },
        ],
      },
    ]
  },

  // Redirect root to today or sign-in (handled in app/page.tsx via middleware)
  // Images: no external hostnames needed for private MVP
  images: {
    remotePatterns: [],
  },
}

export default nextConfig
