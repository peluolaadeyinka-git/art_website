import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000');
  const routes = [
    '',
    '/works',
    '/shop',
    '/exhibitions',
    '/awards',
    '/about',
    '/commissions',
    '/journal',
    '/contact',
    '/terms-and-conditions',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/shop' || route === '/journal' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : 0.8,
  }));
}
