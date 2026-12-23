import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const nextConfig = (phase: string): NextConfig => ({
  // Production builds must not replace stylesheets served by the dev server.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
  reactStrictMode: true,
  devIndicators: false,
  // Keep recently visited routes compiled while switching between demo pages.
  onDemandEntries: { maxInactiveAge: 120_000, pagesBufferLength: 8 },
});

export default nextConfig;

