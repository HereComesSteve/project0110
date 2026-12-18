import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // 局域网 IP 打开时 dev 资源（HMR、字体等）会被 403，页面不 hydrate；只对 `next dev` 生效。
  allowedDevOrigins: ['*.*.*.*', '*.local'],
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  outputFileTracingIncludes: {
    '/api/documents/[docId]/file': ['./storage/documents/standards/ocr/**/*.pdf']
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.slingacademy.com',
        port: ''
      }
    ]
  },
  transpilePackages: ['geist'],
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  }
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
