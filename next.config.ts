import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // High-quality responsive display images; full-resolution artwork masters live in
  // private/artwork-masters and are only served as re-encoded derivatives via /api/artwork.
  images: {
    loader: 'custom',
    loaderFile: './lib/display-image-loader.ts',
    deviceSizes: [480, 640, 828, 1080, 1200, 1600, 2048],
    imageSizes: [32, 64, 96, 128, 256, 384],
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  // Discourage image indexing and automated harvesting of artwork assets.
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, noimageindex, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        source: '/_next/image',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, noimageindex, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/api/artwork/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, noimageindex, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
  // Keep private artwork masters and sharp available to the display image route.
  outputFileTracingIncludes: {
    '/api/artwork/*': ['./private/artwork-masters/**/*', './node_modules/sharp/**/*'],
  },
  serverExternalPackages: ['sharp'],
  output: 'standalone',
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
