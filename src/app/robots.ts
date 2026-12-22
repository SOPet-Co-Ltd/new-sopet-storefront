import type { MetadataRoute } from 'next';

import { getSiteConfig } from '@/lib/seo/metadata';
import { isSiteNoindex } from '@/lib/seo/site-indexing';

export default function robots(): MetadataRoute.Robots {
  const { baseUrl } = getSiteConfig();
  // UAT: keep crawl rules (crawlers must reach pages to see noindex) but stop advertising the sitemap.
  const sitemap = isSiteNoindex() ? undefined : `${baseUrl}/sitemap.xml`;

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/user/',
        '/login',
        '/signout',
        '/login/otp',
        '/cart',
        '/checkout',
        '/payment/',
        '/track/',
        '/order/',
        '/thank-you/',
        '/recommend',
        '/search',
        '/errors-message',
      ],
    },
    ...(sitemap ? { sitemap } : {}),
  };
}
