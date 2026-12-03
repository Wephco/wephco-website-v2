import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['firebase-admin', 'googleapis'],
  // The paid magazine PDFs live in /private (never /public, which anyone can
  // download from). They are read from disk when emailed after a verified
  // payment, so they have to be packaged with the server code for that page.
  outputFileTracingIncludes: {
    '/magazine/payment-success': ['./private/magazines/**/*.pdf'],
  },
  experimental: {
    authInterrupts: true,
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;