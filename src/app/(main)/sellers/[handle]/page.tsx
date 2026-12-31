import type { Metadata } from 'next';
import {
  ProductsDocument,
  StoreBySlugDocument,
  type ProductsQuery,
  type StoreBySlugQuery,
} from '@/lib/graphql/generated/graphql';
import { getPublicClient } from '@/lib/graphql/apollo-rsc';
import {
  buildProductsListingVariables,
  buildSellerStorefrontVariables,
} from '@/lib/graphql/query-variables';
import { runSsrPreloadQueries } from '@/lib/graphql/ssr-preload';
import { SellerStorefront } from '@/components/organisms/SellerTabs';
import { Breadcrumbs } from '@/components/atoms/Breadcrumbs/Breadcrumbs';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { DEFAULT_SITE_DESCRIPTION } from '@/lib/seo/constants';
import { fetchStoreBySlug } from '@/lib/seo/fetch';
import { isSellerIndexable } from '@/lib/seo/indexability';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { buildAbsoluteUrl, buildPageMetadata, buildSellerMetadata } from '@/lib/seo/metadata';
import { decodeRouteParam } from '@/lib/routing/categoryRoutes';
import { buildSellerHref } from '@/lib/routing/sellerRoutes';

export const revalidate = 60;

type Props = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handle = decodeRouteParam(rawHandle);
  const store = await fetchStoreBySlug(handle);

  if (!store) {
    return buildPageMetadata({
      title: 'ร้านค้าไม่พบ',
      description: DEFAULT_SITE_DESCRIPTION,
      path: buildSellerHref(handle),
      robots: { index: false, follow: true },
    });
  }

  return buildSellerMetadata(store, isSellerIndexable(store));
}

export default async function SellerPage({ params }: Props) {
  const { handle: rawHandle } = await params;
  const handle = decodeRouteParam(rawHandle);
  const storeVariables = buildSellerStorefrontVariables({ handle });

  let initialStore: StoreBySlugQuery['storeBySlug'] | undefined;
  let initialProducts: ProductsQuery['products']['items'] | undefined;
  let initialTotal: number | undefined;
  let initialTotalPages: number | undefined;

  const preload = await runSsrPreloadQueries('seller', async () => {
    const storeResult = await getPublicClient().query({
      query: StoreBySlugDocument,
      variables: storeVariables,
    });
    const store = storeResult.data?.storeBySlug ?? null;

    let productsPayload: ProductsQuery['products'] | undefined;

    if (store?.id) {
      const productsVars = buildProductsListingVariables({
        storeId: store.id,
        page: 1,
      });
      const productsResult = await getPublicClient().query({
        query: ProductsDocument,
        variables: productsVars,
      });
      productsPayload = productsResult.data?.products;
    }

    return { store, productsPayload };
  });

  if (preload.ok) {
    initialStore = preload.data.store ?? undefined;
    initialProducts = preload.data.productsPayload?.items;
    initialTotal = preload.data.productsPayload?.pagination.total;
    initialTotalPages = preload.data.productsPayload?.pagination.totalPages;
  } else {
    const store = await fetchStoreBySlug(handle);
    initialStore = store ?? undefined;
  }

  const store = initialStore;

  const sellerPath = buildSellerHref(handle);
  const breadcrumbJsonLd =
    store && isSellerIndexable(store)
      ? buildBreadcrumbJsonLd([
          { name: 'หน้าแรก', url: buildAbsoluteUrl('/') },
          { name: store.name, url: buildAbsoluteUrl(sellerPath) },
        ])
      : null;

  return (
    <>
      {breadcrumbJsonLd ? <JsonLdScript data={breadcrumbJsonLd} /> : null}
      <main className="w-full min-h-[calc(100dvh-109px)] px-4 py-4 lg:px-20">
        {store ? (
          <div className="mb-2">
            <Breadcrumbs
              items={[
                { label: 'หน้าแรก', path: '/' },
                { label: store.name, path: sellerPath },
              ]}
            />
          </div>
        ) : null}
        <SellerStorefront
          handle={handle}
          activeTab="products"
          initialStore={initialStore}
          initialProducts={initialProducts}
          initialTotal={initialTotal}
          initialTotalPages={initialTotalPages}
        />
      </main>
    </>
  );
}
