import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Your Next.js config here
  images: {
    minimumCacheTTL: 2678400, // THIS IS TEMP: REMOVE WHEN LIMIT RESET
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.amazonaws.com', // For S3
      },
      {
        protocol: 'https',
        hostname: 's3.*.amazonaws.com', // For S3 with region
      },
      // Add your custom domain if using CloudFront
      // {
      //   protocol: 'https',
      //   hostname: 'your-cloudfront-domain.cloudfront.net',
      // },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  async redirects() {
    return [
      {
        source: '/writing',
        destination: '/articles',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: 'https://eu-assets.i.posthog.com/static/:path*',
      },
      {
        source: '/ingest/:path*',
        destination: 'https://eu.i.posthog.com/:path*',
      },
    ]
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
