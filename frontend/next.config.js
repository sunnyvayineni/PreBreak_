/** @type {import('next').NextConfig} */
const backendUrl = process.env.BACKEND_API_URL || 'http://backend:8080/api';
const analysisUrl = process.env.ANALYSIS_SERVICE_URL || 'http://analysis-service:8000';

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
