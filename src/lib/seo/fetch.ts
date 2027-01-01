import { cache } from 'react';

import { getPublicClient } from '@/lib/graphql/apollo-rsc';
import {
  ApprovedCategoriesDocument,
  BlogPostBySlugDocument,
  BlogPostsDocument,
  ProductByIdDocument,
  ProductsDocument,
  StoreBySlugDocument,
  StoreShippingOptionsDocument,
  StoresDocument,
  type BlogPostBySlugQuery,
  type BlogPostsQuery,
  type ProductByIdQuery,
  type ProductsQuery,
  type StoreShippingOptionsQuery,
} from '@/lib/graphql/generated/graphql';
import {
  buildApprovedCategoriesVariables,
  buildProductByIdVariables,
  buildProductsListingVariables,
  buildSellerStorefrontVariables,
} from '@/lib/graphql/query-variables';
import { STORE_STATUS_APPROVED } from './constants';

const SITEMAP_PRODUCTS_PAGE_LIMIT = 250;

type ProductDetail = NonNullable<ProductByIdQuery['product']>;
type SitemapProduct = ProductsQuery['products']['items'][number];
type StoreShippingOption = StoreShippingOptionsQuery['storeShippingOptions'][number];

async function queryProductById(id: string): Promise<ProductDetail | null> {
  try {
    const result = await getPublicClient().query({
      query: ProductByIdDocument,
      variables: buildProductByIdVariables({ id }),
    });

    return result.data?.product ?? null;
  } catch {
    return null;
  }
}

export const fetchProductById = cache(queryProductById);

async function queryApprovedCategories() {
  try {
    const result = await getPublicClient().query({
      query: ApprovedCategoriesDocument,
      variables: buildApprovedCategoriesVariables(),
    });

    return result.data?.approvedCategories ?? [];
  } catch {
    return null;
  }
}

export const fetchApprovedCategories = cache(queryApprovedCategories);

async function queryStoreBySlug(slug: string) {
  try {
    const result = await getPublicClient().query({
      query: StoreBySlugDocument,
      variables: buildSellerStorefrontVariables({ handle: slug }),
    });

    return result.data?.storeBySlug ?? null;
  } catch {
    return null;
  }
}

export const fetchStoreBySlug = cache(queryStoreBySlug);

/** The shop's active delivery options, the same list checkout charges from. `null` = unavailable. */
async function queryStoreShippingOptions(storeId: string): Promise<StoreShippingOption[] | null> {
  try {
    const result = await getPublicClient().query({
      query: StoreShippingOptionsDocument,
      variables: { storeId },
    });

    return result.data?.storeShippingOptions ?? [];
  } catch (error) {
    console.error('[seo] store-shipping-options', error);
    return null;
  }
}

export const fetchStoreShippingOptions = cache(queryStoreShippingOptions);

async function queryAllSitemapProducts(): Promise<SitemapProduct[] | null> {
  const allItems: SitemapProduct[] = [];

  try {
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const result = await getPublicClient().query({
        query: ProductsDocument,
        variables: buildProductsListingVariables({
          page,
          limit: SITEMAP_PRODUCTS_PAGE_LIMIT,
        }),
      });

      const products = result.data?.products;
      if (!products) {
        break;
      }

      allItems.push(...products.items);
      totalPages = products.pagination.totalPages;
      page += 1;
    }

    return allItems;
  } catch {
    return null;
  }
}

export const fetchAllSitemapProducts = cache(queryAllSitemapProducts);

async function queryApprovedStores() {
  try {
    const result = await getPublicClient().query({
      query: StoresDocument,
    });

    const stores = result.data?.stores ?? [];
    return stores.filter((store) => store.status === STORE_STATUS_APPROVED);
  } catch {
    return null;
  }
}

export const fetchApprovedStores = cache(queryApprovedStores);

const SITEMAP_BLOG_PAGE_LIMIT = 50;
const DEFAULT_BLOG_PAGE_LIMIT = 12;

export type BlogPostCard = BlogPostsQuery['blogPosts']['items'][number];
export type BlogPostDetail = NonNullable<BlogPostBySlugQuery['blogPostBySlug']>;

async function queryBlogPosts(page: number, limit: number) {
  try {
    const result = await getPublicClient().query({
      query: BlogPostsDocument,
      variables: { page, limit },
    });

    return result.data?.blogPosts ?? null;
  } catch {
    return null;
  }
}

export const fetchBlogPosts = cache((page = 1, limit = DEFAULT_BLOG_PAGE_LIMIT) =>
  queryBlogPosts(page, limit),
);

async function queryBlogPostBySlug(slug: string) {
  try {
    const result = await getPublicClient().query({
      query: BlogPostBySlugDocument,
      variables: { slug },
    });

    return result.data?.blogPostBySlug ?? null;
  } catch {
    return null;
  }
}

export const fetchBlogPostBySlug = cache(queryBlogPostBySlug);

async function queryAllSitemapBlogPosts(): Promise<Array<{
  slug: string;
  updatedAt: string;
}> | null> {
  const allItems: Array<{ slug: string; updatedAt: string }> = [];

  try {
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const result = await getPublicClient().query({
        query: BlogPostsDocument,
        variables: { page, limit: SITEMAP_BLOG_PAGE_LIMIT },
      });

      const blogPosts = result.data?.blogPosts;
      if (!blogPosts) {
        break;
      }

      for (const item of blogPosts.items) {
        allItems.push({ slug: item.slug, updatedAt: item.updatedAt });
      }

      totalPages = blogPosts.pagination.totalPages;
      page += 1;
    }

    return allItems;
  } catch {
    return null;
  }
}

export const fetchAllSitemapBlogPosts = cache(queryAllSitemapBlogPosts);
