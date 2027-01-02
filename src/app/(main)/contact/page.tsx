import type { Metadata } from 'next';

import { ContactPage } from '@/components/pages/ContactPage';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { CONTACT_PAGE } from '@/lib/constants/contactPage';
import { buildBreadcrumbJsonLd, buildContactPageJsonLd } from '@/lib/seo/json-ld';
import { buildAbsoluteUrl, buildPageMetadata, getSiteConfig } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: CONTACT_PAGE.title,
  description: CONTACT_PAGE.description,
  path: CONTACT_PAGE.path,
  robots: { index: true, follow: true },
});

export default function Page() {
  const pageUrl = buildAbsoluteUrl(CONTACT_PAGE.path);
  const contactPageJsonLd = buildContactPageJsonLd(getSiteConfig(), {
    name: `${getSiteConfig().siteName} | ${CONTACT_PAGE.title}`,
    description: CONTACT_PAGE.description,
    url: pageUrl,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'หน้าแรก', url: buildAbsoluteUrl('/') },
    { name: 'ติดต่อเรา', url: pageUrl },
  ]);

  return (
    <>
      <JsonLdScript data={[contactPageJsonLd, breadcrumbJsonLd]} />
      <ContactPage />
    </>
  );
}
