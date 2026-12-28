/** @type {import('next').NextConfig} */
// Rewrites are fixed at build time; the Dockerfile sets these to the compose service names
const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:8080/api';
const analysisUrl = process.env.ANALYSIS_SERVICE_URL || 'http://127.0.0.1:8000';

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/backend/:path*',
        destination: `${backendUrl}/:path*`,
      },
      {
        source: '/api/analysis/:path*',
        destination: `${analysisUrl}/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
