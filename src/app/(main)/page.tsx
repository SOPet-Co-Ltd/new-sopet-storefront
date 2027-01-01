import type { Metadata } from 'next';

import HomePage from '@/components/pages/HomePage';
import { HOME_FAQ_ITEMS } from '@/components/sections/HomeFaqSection/faq-items';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { getPublicClient } from '@/lib/graphql/apollo-rsc';
import {
  ApprovedCategoriesDocument,
  PlatformBannersDocument,
  RecommendedProductsDocument,
  type ApprovedCategoriesQuery,
  type PlatformBannersQuery,
  type RecommendedProductsQuery,
} from '@/lib/graphql/generated/graphql';
import {
  buildApprovedCategoriesVariables,
  buildRecommendedProductsVariables,
} from '@/lib/graphql/query-variables';
import { runSsrPreloadQueries } from '@/lib/graphql/ssr-preload';
import { buildFaqJsonLd, buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo/json-ld';
import { buildHomeMetadata, getSiteConfig } from '@/lib/seo/metadata';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata();
}

const RECOMMENDED_LIMIT = 25;

export default async function Home() {
  const categoriesVariables = buildApprovedCategoriesVariables();
  const recommendedVariables = buildRecommendedProductsVariables({
    limit: RECOMMENDED_LIMIT,
  });

  let initialCategories: ApprovedCategoriesQuery['approvedCategories'] | undefined;
  let initialRecommendedProducts: RecommendedProductsQuery['recommendedProducts'] | undefined;
  let initialBanners: PlatformBannersQuery['platformBanners'] | undefined;

  const preload = await runSsrPreloadQueries('home', async () => {
    const [categoriesResult, recommendedResult, bannersResult] = await Promise.all([
      getPublicClient().query({
        query: ApprovedCategoriesDocument,
        variables: categoriesVariables,
      }),
      getPublicClient().query({
        query: RecommendedProductsDocument,
        variables: recommendedVariables,
      }),
      getPublicClient().query({
        query: PlatformBannersDocument,
      }),
    ]);

    return {
      categories: categoriesResult.data?.approvedCategories,
      recommendedProducts: recommendedResult.data?.recommendedProducts,
      banners: bannersResult.data?.platformBanners,
    };
  });

  if (preload.ok) {
    initialCategories = preload.data.categories;
    initialRecommendedProducts = preload.data.recommendedProducts;
    initialBanners = preload.data.banners;
  }

  const siteConfig = getSiteConfig();
  const organizationJsonLd = buildOrganizationJsonLd(siteConfig);
  const webSiteJsonLd = buildWebSiteJsonLd(siteConfig);
  const faqJsonLd = buildFaqJsonLd(HOME_FAQ_ITEMS);

  return (
    <>
      <JsonLdScript data={[organizationJsonLd, webSiteJsonLd, faqJsonLd]} />
      <HomePage
        initialCategories={initialCategories}
        initialRecommendedProducts={initialRecommendedProducts}
        initialBanners={initialBanners}
      />
    </>
  );
}
