const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    optimizePackageImports: [
      '@mui/material',
      '@mui/icons-material',
      '@mui/lab',
      'date-fns',
      'react-redux',
      '@reduxjs/toolkit',
    ],
    swcPlugins: [],
  },
  webpack: (config, { webpack }) => {
    config.plugins.push(
      new webpack.IgnorePlugin({
        resourceRegExp: /^\.\/locale$/,
        contextRegExp: /moment$/,
      })
    );
    return config;
  },
  modularizeImports: {
    '@mui/material': {
      transform: '@mui/material/{{member}}',
    },
    '@mui/icons-material': {
      transform: '@mui/icons-material/{{member}}',
    },
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  async headers() {
    return [
      {
        source: '/:all*(svg|jpg|jpeg|png|webp|avif|ico|woff|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/backend-api/api/v1/store-categories/items',
        destination: '/api/edge-catalog/items',
      },
      {
        source: '/backend-api/api/v1/categories',
        destination: '/api/edge-catalog/categories',
      },
      {
        source: '/backend-api/api/v1/get-combined-data',
        destination: '/api/edge-catalog/combined-data',
      },
      {
        source: '/backend-api/api/v1/module',
        destination: '/api/edge-public/module',
      },
      {
        source: '/backend-api/api/v1/react-landing-page',
        destination: '/api/edge-public/react-landing-page',
      },
      {
        source: '/backend-api/api/v1/items/suggested',
        destination: '/api/edge-public/items/suggested',
      },
      {
        source: '/backend-api/api/v1/banners',
        destination: '/api/edge-public/banners',
      },
      {
        source: '/backend-api/api/v1/banners/:path*',
        destination: '/api/edge-public/banners/:path*',
      },
      {
        source: '/backend-api/api/v1/config',
        destination: '/api/edge-public/config',
      },
      {
        source: '/backend-api/api/v1/stores/details/:path*',
        destination: '/api/edge-public/stores/details/:path*',
      },
      {
        source: '/backend-api/api/:path*',
        destination: `${(process.env.NEXT_PUBLIC_BASE_URL || 'https://admin.domains4gulf.com').replace(/\/+$/, '')}/api/:path*`,
      },
      {
        source: '/backend-api/:path*',
        destination: `${(process.env.NEXT_PUBLIC_BASE_URL || 'https://admin.domains4gulf.com').replace(/\/+$/, '')}/api/:path*`,
      },
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '**',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**',
        pathname: '/**',
      },
    ],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: false,
});

module.exports = withBundleAnalyzer(nextConfig);
