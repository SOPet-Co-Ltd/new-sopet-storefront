import type { Metadata } from 'next';

import { FaqPage } from '@/components/pages/FaqPage';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { FAQ_ITEMS, FAQ_PAGE } from '@/lib/constants/faqPage';
import { buildFaqPageGraphJsonLd } from '@/lib/seo/json-ld';
import { buildAbsoluteUrl, buildPageMetadata, getSiteConfig } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: FAQ_PAGE.title,
  description: FAQ_PAGE.description,
  path: FAQ_PAGE.path,
  robots: { index: true, follow: true },
});

export default function Page() {
  const pageUrl = buildAbsoluteUrl(FAQ_PAGE.path);
  const faqGraphJsonLd = buildFaqPageGraphJsonLd(
    getSiteConfig(),
    {
      name: FAQ_PAGE.jsonLdName,
      description: FAQ_PAGE.description,
      url: pageUrl,
      breadcrumbName: FAQ_PAGE.breadcrumbLabel,
    },
    FAQ_ITEMS,
  );

  return (
    <>
      <JsonLdScript data={faqGraphJsonLd} />
      <FaqPage />
    </>
  );
}
