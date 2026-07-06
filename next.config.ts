import type { NextConfig } from 'next';
import { execSync } from 'node:child_process';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

// User's custom Next.js configuration
// NOTE: basePath is handled by Webflow Cloud builder
const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  // Expose the mount path to client code as an env var so client-side
  // fetch() calls can prefix it (Next.js's basePath only auto-prefixes
  // <Link>/<Image>/router, not fetch).
  env: {
    NEXT_PUBLIC_BASE_PATH: process.env.COSMIC_MOUNT_PATH || '',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.example.com',
      },
    ],
  },
};

// Build-time secret-redaction test hook. During the production build — what
// `opennextjs-cloudflare build` runs in the Webflow Cloud cosmic builder — run
// the npm script so its stdout flows through the builder's log pipeline and
// exercises secret redaction. No-op during `next dev`. Remove this hook and
// scripts/print-buildtime-env.mjs after testing.
export default (phase: string): NextConfig => {
  if (phase === PHASE_PRODUCTION_BUILD) {
    try {
      execSync('npm run buildtime:secret-check', { stdio: 'inherit' });
    } catch (error) {
      console.error('[cld2208-test] buildtime:secret-check failed', error);
    }
  }

  return nextConfig;
};
