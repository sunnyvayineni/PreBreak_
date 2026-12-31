/** @type {import('next').NextConfig} */
// Rewrites are fixed at build time; the Dockerfile sets these to the compose service names
const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:8080/api';
const analysisUrl = process.env.ANALYSIS_SERVICE_URL || 'http://127.0.0.1:8000';

const moved = {
  'pr-inspector': 'review',
  'api-contract': 'api',
  'db-migration': 'database',
  architecture: 'map',
  findings: 'code',
  'code-viewer': 'code',
  assistant: 'ask',
  reports: 'report',
  billing: '',
};

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The online demo has no accounts service. Set BACKEND_API_URL on Vercel once there is one.
  env: { DEMO_ONLY: process.env.VERCEL && !process.env.BACKEND_API_URL ? 'yes' : '' },
  // Archives of up to 100 MB pass through the proxy
  experimental: { proxyClientMaxBodySize: '110mb' },
  async rewrites() {
    return [
      { source: '/api/backend/:path*', destination: `${backendUrl}/:path*` },
      // On Vercel the engine runs in api/engine.py, unless ANALYSIS_SERVICE_URL names another one
      process.env.VERCEL && !process.env.ANALYSIS_SERVICE_URL
        ? { source: '/api/analysis/:enginePath*', destination: '/api/engine' }
        : { source: '/api/analysis/:path*', destination: `${analysisUrl}/:path*` },
    ];
  },
  async redirects() {
    return Object.entries(moved).map(([from, to]) => ({
      source: `/dashboard/${from}`,
      destination: `/dashboard/${to}`,
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};
