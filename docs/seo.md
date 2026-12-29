# SEO

SEO logic lives in `src/lib/seo/`, with root-level Next.js conventions (`robots.ts`, `sitemap.ts`) and a route handler (`llms.txt/route.ts`) consuming it.

## Metadata

**File:** `src/lib/seo/metadata.ts`

`buildPageMetadata()` is the shared builder — every page-level metadata function (`buildHomeMetadata`, `buildProductMetadata`, `buildCategoryMetadata`, `buildSellerMetadata`, `buildSearchMetadata`, `buildPolicyPageMetadata`) calls it. It sets:

- `title`, truncated `description` (Markdown stripped via `stripMarkdownForMeta`)
- `alternates.canonical` from `NEXT_PUBLIC_BASE_URL`
- `openGraph` and `twitter` cards, with `og:image` falling back to `DEFAULT_OG_IMAGE_PATH` (`src/lib/seo/constants.ts`)
- `robots` — passed per-page based on indexability rules

Site name/base URL resolve via `getSiteConfig()` from `NEXT_PUBLIC_SITE_NAME` / `NEXT_PUBLIC_BASE_URL`.

**Streaming:** product, category and seller pages stream metadata into `<body>` for browsers. Google only accepts `rel="canonical"` in `<head>`, so `htmlLimitedBots` in `next.config.ts` (`src/lib/seo/html-limited-bots.ts`) adds Googlebot to the Next.js default list of crawlers that get metadata in `<head>`. To check a page, request it with a Googlebot user agent; "Test live URL" in Search Console uses a different one.

Root metadata defaults (title template, `openGraph.siteName`, Google Search Console verification) are built by `buildRootMetadata()` in `src/app/layout.tsx`.

## Indexability rules

**File:** `src/lib/seo/indexability.ts`

| Page     | Indexable when                                                                                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product  | Published (`product.status === 'published'`) — `isProductIndexable`. This includes `special` products: they are only hidden from on-site listings, and their pages stay on Google. |
| Seller   | `store.status === 'approved'` (`isSellerIndexable`)                                                                                                                                |
| Category | Page 1 and no filter query params (`petType`, `brand`, `tag`, `minPrice`, `maxPrice`) — `getCategoryIndexation`                                                                    |
| Search   | Never indexed (`getSearchIndexation`)                                                                                                                                              |

Non-indexable pages still render `follow: true` (except search) so link equity flows without being indexed themselves.

## JSON-LD

**File:** `src/lib/seo/json-ld.ts` · **Component:** `src/components/seo/JsonLdScript.tsx`

- `buildProductJsonLd(product, pageUrl, reviews?, shippingOptions?)` — `Product` schema with:
  - `Offer` (price from server-fetched data only, never client variant-selection state; includes `seller` when the store is present)
  - `shippingDetails` per active store delivery option: the fee, plus transit days when the option name or description states one clear range such as `ถึงภายใน 1-2 วัน`. Google may not show shipping details without the days. Handling time (`HANDLING_DAYS`, 0-2 days) follows the shop's daily cut-off and its Sunday-to-Monday rule. It is not a field in the system, so update it when those change. Working days (`วันทำการ`), several different ranges or preparation time are not published as transit days, and pickup or limited-area options (`รับที่ร้าน`, `เฉพาะ...`) are skipped
  - `hasMerchantReturnPolicy` from `/policy/refund-policy`; update `buildReturnPolicyJsonLd` when that page changes (`json-ld.test.ts` checks both)
  - `brand` when `brandName` is present (approved catalog brand)
  - `AggregateRating` when `reviewCount > 0` (`bestRating: 5`, `worstRating: 1`)
  - up to 4 `Review` entries from the server-fetched review list (matches the PDP’s initial visible count)
- `buildFaqJsonLd()` — `FAQPage` from `HOME_FAQ_ITEMS`, emitted on the homepage only (product pages may still show the FAQ UI without duplicating FAQ schema)
- `buildWebPageJsonLd()` — policy and regulatory pages (`/policy/*`, `/security`) via `PolicyMarkdownLayout`, with breadcrumbs
- `buildCollectionPageJsonLd()` — indexable category listings, with breadcrumbs
- `buildOrganizationJsonLd()`, `buildWebSiteJsonLd()` (includes `SearchAction` for sitelinks search box), `buildBreadcrumbJsonLd()`

Product pages SSR-fetch `productReviews` alongside the product so review text is in the first HTML and in JSON-LD. A review-query failure still renders the product page and omits the `review` array. Delivery options (`fetchStoreShippingOptions`) follow the same rule and only omit `shippingDetails`.

`JsonLdScript` renders `<script type="application/ld+json">`, escaping `<` and returning `null` for empty payloads.

## Sitemap

**File:** `src/app/sitemap.ts` → `src/lib/seo/sitemap-sources.ts`

`collectSitemapUrls()` combines the home page, all `POLICY_PATHS`, `REGULATORY_PATHS` (e.g. `/security`), and GraphQL-backed approved categories, published products, and approved stores (fetched in parallel via `src/lib/seo/fetch.ts`). If a GraphQL source fails, its URLs are omitted rather than failing the whole sitemap. Revalidates hourly (`revalidate = 3600`).

## Robots

**File:** `src/app/robots.ts`

Disallows account, auth, cart, checkout, payment, order-tracking, order-confirmation, thank-you, recommend, and search paths. Points to `${baseUrl}/sitemap.xml`.

## `llms.txt`

**File:** `src/app/llms.txt/route.ts`

Plain-text route handler describing the site to LLM crawlers: home URL, live approved categories from GraphQL (`fetchApprovedCategories`), policy links, trust/security links (`REGULATORY_PATHS`), URL patterns, and notes that search/checkout/account/order-tracking are not intended for indexing and that each product page carries that product’s rating and reviews. If the category fetch fails, category lines are omitted. Revalidates daily (`revalidate = 86400`).

## Non-production noindex (UAT)

**File:** `src/lib/seo/site-indexing.ts`

Set `SITE_NOINDEX=true` on the UAT Vercel project only (never on production). When on:

- every response gets `X-Robots-Tag: noindex, nofollow` (`next.config.ts` headers)
- `buildPageMetadata()` emits `robots: { index: false, follow: false }`
- `robots.txt` keeps the crawl rules but no longer lists the sitemap

Crawling is not blocked on purpose: crawlers must fetch a page to see `noindex`, so a robots.txt `Disallow: /` would keep already-indexed UAT URLs in search results. The flag is read at build time for headers — redeploy after changing it.

## Related docs

- [Routing](routing.md)
- [Folder structure](folder-structure.md)
