import type { Metadata } from 'next';

import { AboutPage } from '@/components/pages/AboutPage';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { ABOUT_PAGE } from '@/lib/constants/aboutPage';
import { buildAboutPageJsonLd, buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { buildAbsoluteUrl, buildPageMetadata, getSiteConfig } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: ABOUT_PAGE.title,
  description: ABOUT_PAGE.description,
  path: ABOUT_PAGE.path,
  robots: { index: true, follow: true },
});

export default function Page() {
  const pageUrl = buildAbsoluteUrl(ABOUT_PAGE.path);
  const aboutPageJsonLd = buildAboutPageJsonLd(getSiteConfig(), {
    name: ABOUT_PAGE.title,
    description: ABOUT_PAGE.description,
    url: pageUrl,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'หน้าแรก', url: buildAbsoluteUrl('/') },
    { name: ABOUT_PAGE.title, url: pageUrl },
  ]);

  return (
    <>
      <JsonLdScript data={[aboutPageJsonLd, breadcrumbJsonLd]} />
      <AboutPage />
    </>
  );
}
