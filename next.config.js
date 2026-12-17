// Who may show the public demo (/demo) inside a frame: the portfolio site. Space-separated origins; add a custom
// domain here (or via DEMO_FRAME_ANCESTORS in Vercel) when the portfolio gets one.
const DEMO_FRAME_ANCESTORS = process.env.DEMO_FRAME_ANCESTORS || 'https://engineering-workshop-chi.vercel.app'

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // Everything except the demo: only this site may frame it (protects the signed-in app from clickjacking).
        source: '/:path((?!demo(?:/|$)).*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/demo/:path*',
        headers: [{ key: 'Content-Security-Policy', value: `frame-ancestors 'self' ${DEMO_FRAME_ANCESTORS}` }],
      },
    ]
  },
}

module.exports = nextConfig
