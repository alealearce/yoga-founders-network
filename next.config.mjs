import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { hostname: 'yogafoundersnetwork.com' },
      { protocol: 'https', hostname: '**' },
    ],
  },

  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.yogafoundersnetwork.com' }],
        destination: 'https://yogafoundersnetwork.com/:path*',
        permanent: true,
      },

      // Canonical category paths are /yogastudio, /yogateacher, /yogaschool,
      // /retreatcenter, /yogaproducts, /yogaworkshops. Permanent-redirect
      // every alias so search engines consolidate authority.
      { source: '/studios',           destination: '/yogastudio',    permanent: true },
      { source: '/teachers',          destination: '/yogateacher',   permanent: true },
      { source: '/schools',           destination: '/yogaschool',    permanent: true },
      { source: '/retreats',          destination: '/retreatcenter', permanent: true },
      { source: '/products',          destination: '/yogaproducts',  permanent: true },
      { source: '/workshops',         destination: '/yogaworkshops', permanent: true },
      { source: '/services/schools',  destination: '/yogaschool',    permanent: true },
      { source: '/services/retreats', destination: '/retreatcenter', permanent: true },
      { source: '/services/products', destination: '/yogaproducts',  permanent: true },
      { source: '/services/workshops',destination: '/yogaworkshops', permanent: true },

      // Nirvana Yoga School: two keyword-titled listings merged into one (2026-10-12).
      { source: '/retreatcenter/3-day-meditation-retreat-rishikesh-rishikesh-6i2xr', destination: '/yogaschool/nirvana-yoga-school-rishikesh-6i2xr', permanent: true },
      { source: '/yogaproducts/200-hour-yoga-course-rishikesh-rishikesh-04fj6',      destination: '/yogaschool/nirvana-yoga-school-rishikesh-6i2xr', permanent: true },

      // Rishikesh doubles merged (2026-12-09): the second copy of each school is hidden.
      { source: '/yogaschool/samadhi-yoga-ashram-rishikesh',     destination: '/yogaschool/samadhi-yoga-ashram-rishikesh-7mmdo', permanent: true },
      { source: '/listing/samadhi-yoga-ashram-rishikesh',        destination: '/yogaschool/samadhi-yoga-ashram-rishikesh-7mmdo', permanent: true },
      { source: '/yogaschool/ekattva-yogshala-rishikesh-t4pt5',  destination: '/retreatcenter/ekattva-yoshala-rishikesh-8ja0i',  permanent: true },
      { source: '/listing/ekattva-yogshala-rishikesh-t4pt5',     destination: '/retreatcenter/ekattva-yoshala-rishikesh-8ja0i',  permanent: true },

      // The site went standalone 2026-12 (no database, no accounts). Claim, edit
      // and story pages land on the request form; account pages go home and stay
      // temporary in case sign-in returns.
      { source: '/claim', destination: '/submit', permanent: false },
      { source: '/claim/:path*', destination: '/submit', permanent: false },
      { source: '/get-featured', destination: '/submit', permanent: false },
      { source: '/edit-listing', destination: '/submit', permanent: false },
      { source: '/dashboard/edit/:path*', destination: '/submit', permanent: false },
      { source: '/submit/:path+', destination: '/submit', permanent: false },
      { source: '/login', destination: '/', permanent: false },
      { source: '/signup', destination: '/', permanent: false },
      { source: '/forgot-password', destination: '/', permanent: false },
      { source: '/reset-password', destination: '/', permanent: false },
      { source: '/unsubscribe', destination: '/', permanent: false },
      { source: '/dashboard', destination: '/', permanent: false },
      { source: '/dashboard/:path*', destination: '/', permanent: false },
      { source: '/admin', destination: '/', permanent: false },
      { source: '/admin/:path*', destination: '/', permanent: false },
    ];
  },

  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://*.vercel-insights.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' https: data: blob:",
      "connect-src 'self' https://*.vercel-insights.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com https://stats.g.doubleclick.net",
      "frame-src 'none'",
      "worker-src 'self' blob:",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Content-Security-Policy', value: csp },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
