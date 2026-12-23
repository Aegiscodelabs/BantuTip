import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Keep recently visited routes compiled while switching between demo pages.
  onDemandEntries: { maxInactiveAge: 120_000, pagesBufferLength: 8 },
};

export default nextConfig;

