import { getDefaultVariant } from '@/components/organisms/ProductDetailsVariantSelection/variantUtils';
import type { ProductDetail } from '@/lib/hooks/useProduct';
import type { ProductReview } from '@/lib/hooks/useReviews';

import { ABOUT_STORY, COMPANY_FOUNDER } from '@/lib/constants/aboutPage';
import {
  COMPANY_ALTERNATE_NAMES,
  COMPANY_INFO,
  COMPANY_PHONE_E164,
  COMPANY_POSTAL_ADDRESS,
  COMPANY_SOCIAL_URLS,
} from '@/lib/constants/companyInfo';
import { buildSellerHref } from '@/lib/routing/sellerRoutes';
import {
  buildAbsoluteUrl,
  getSiteConfig,
  resolveAbsoluteImageUrl,
  sanitizeMetaDescription,
} from './metadata';

export type SiteConfig = {
  baseUrl: string;
  siteName: string;
};

type BreadcrumbItem = {
  name: string;
  url: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type JsonLdShippingOption = {
  name: string;
  description?: string | null;
  price: number;
  isActive: boolean;
};

/** Matches the PDP's initial visible review count. */
export const PRODUCT_JSON_LD_REVIEW_LIMIT = 4;

/**
 * JSON-LD offer price must come from server-fetched product data only — never from
 * client-side variant selection state, so structured data matches the initial SSR price
 * (cheapest in-stock variant, same as the PDP default selection).
 */
export function getDefaultOfferPrice(product: ProductDetail): number {
  const defaultVariant = getDefaultVariant(product.variants);
  return defaultVariant?.price ?? product.basePrice;
}

function getDefaultStockQuantity(product: ProductDetail): number {
  const defaultVariant = getDefaultVariant(product.variants);
  if (defaultVariant != null) {
    return defaultVariant.stockQuantity;
  }

  return product.basePrice > 0 ? 1 : 0;
}

export function mapAvailability(stockQuantity: number): string {
  return stockQuantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
}

function collectProductImages(product: ProductDetail): string[] {
  const images = new Set<string>();

  const thumbnailUrl = resolveAbsoluteImageUrl(product.thumbnailUrl);
  if (thumbnailUrl) {
    images.add(thumbnailUrl);
  }

  for (const image of product.images ?? []) {
    const imageUrl = resolveAbsoluteImageUrl(image.imageUrl);
    if (imageUrl) {
      images.add(imageUrl);
    }
  }

  return [...images];
}

function mapReviewToJsonLd(review: ProductReview): Record<string, unknown> {
  const reviewJsonLd: Record<string, unknown> = {
    '@type': 'Review',
    author: {
      '@type': 'Person',
      name: review.customerName || 'ลูกค้า',
    },
    datePublished: review.createdAt,
    reviewRating: {
      '@type': 'Rating',
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
  };

  const body = review.comment?.trim();
  if (body) {
    reviewJsonLd.reviewBody = body;
  }

  return reviewJsonLd;
}

/**
 * Pickup or limited-area options must not be published as delivery to all of Thailand.
 * `[^\u0e49]` (mai tho) keeps "ผู้รับที่บ้าน" and "ได้รับที่บ้าน", which are home delivery.
 */
const NOT_NATIONWIDE_DELIVERY = /เฉพาะ|(?:^|[^\u0e49])รับ(?:สินค้า|ของ)?\s*(?:เอง|ที่|หน้าร้าน)/;

/** Wording that makes a day range mean something other than calendar days in transit. */
const NOT_TRANSIT_DAYS = /วัน\s*ทำการ|วันหยุด|เสาร์|เตรียม/;

/**
 * Days from order to handing the parcel to the carrier. 0: a paid order the shop confirms before
 * the daily cut-off (home FAQ) ships that day. 2: the longest normal wait, from Saturday after
 * the cut-off to Monday, because the delivery option says Sunday parcels go out on Monday.
 * Sopet is the only store; a second one needs its own value.
 */
const HANDLING_DAYS = { minValue: 0, maxValue: 2 };

function getOptionText(option: JsonLdShippingOption): string {
  return `${option.name} ${option.description ?? ''}`;
}

/**
 * Days in transit as the shop words it in the option, e.g. "EMS (ถึงภายใน 1-2 วัน)".
 * Returns undefined unless the text states exactly one clear range, so a delivery time is
 * never guessed; Google then still reads the fee but may not show the shipping details.
 */
function buildDeliveryTime(option: JsonLdShippingOption): Record<string, unknown> | undefined {
  const text = getOptionText(option);
  if (NOT_TRANSIT_DAYS.test(text)) {
    return undefined;
  }

  const ranges = [...text.matchAll(/(?:^|[^\d.])(\d+)\s*[-\u2013]\s*(\d+)\s*วัน/g)].map(
    ([, min, max]) => ({ minValue: Number(min), maxValue: Number(max) }),
  );
  const [first] = ranges;
  const isSameRange = (range: typeof first) =>
    range.minValue === first.minValue && range.maxValue === first.maxValue;
  if (!first || first.minValue > first.maxValue || !ranges.every(isSameRange)) {
    return undefined;
  }

  return {
    '@type': 'ShippingDeliveryTime',
    handlingTime: {
      '@type': 'QuantitativeValue',
      ...HANDLING_DAYS,
      unitCode: 'DAY',
    },
    transitTime: {
      '@type': 'QuantitativeValue',
      ...first,
      unitCode: 'DAY',
    },
  };
}

function mapShippingOptionToJsonLd(option: JsonLdShippingOption): Record<string, unknown> {
  const details: Record<string, unknown> = {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: option.price,
      currency: 'THB',
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: 'TH',
    },
  };

  const deliveryTime = buildDeliveryTime(option);
  if (deliveryTime) {
    details.deliveryTime = deliveryTime;
  }

  return details;
}

/**
 * Return terms from section 4 of /policy/refund-policy (the shop's 21 Dec 2026 version;
 * json-ld.test.ts checks the page still states them). The 2 days are the deadline to report a
 * return; the page sets no separate deadline for sending the item back.
 *
 * The 5% fee and unopened-parcel rule apply to change-of-mind returns only. `restockingFee`
 * cannot say that and would read as covering damaged items too, so it is left out. The link
 * points other readers to the full terms (Google does not use it on product offers).
 */
function buildReturnPolicyJsonLd(): Record<string, unknown> {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'TH',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 2,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    merchantReturnLink: buildAbsoluteUrl('/policy/refund-policy'),
  };
}

export function buildProductJsonLd(
  product: ProductDetail,
  pageUrl: string,
  reviews: ProductReview[] = [],
  shippingOptions: JsonLdShippingOption[] = [],
): Record<string, unknown> {
  const price = getDefaultOfferPrice(product);
  const defaultVariant = getDefaultVariant(product.variants);
  const description = sanitizeMetaDescription(product.description ?? product.name);
  const images = collectProductImages(product);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description,
    url: pageUrl,
  };

  if (price > 0) {
    const offer: Record<string, unknown> = {
      '@type': 'Offer',
      price,
      priceCurrency: 'THB',
      availability: mapAvailability(getDefaultStockQuantity(product)),
      url: pageUrl,
    };

    if (product.store?.name) {
      const seller: Record<string, unknown> = {
        '@type': 'Organization',
        name: product.store.name,
      };
      if (product.store.slug) {
        seller.url = buildAbsoluteUrl(buildSellerHref(product.store.slug));
      }
      offer.seller = seller;
    }

    const deliveryOptions = shippingOptions.filter(
      (option) => option.isActive && !NOT_NATIONWIDE_DELIVERY.test(getOptionText(option)),
    );
    if (deliveryOptions.length > 0) {
      offer.shippingDetails = deliveryOptions.map(mapShippingOptionToJsonLd);
    }

    offer.hasMerchantReturnPolicy = buildReturnPolicyJsonLd();

    jsonLd.offers = offer;
  }

  if (images.length > 0) {
    jsonLd.image = images.length === 1 ? images[0] : images;
  }

  if (defaultVariant?.sku) {
    jsonLd.sku = defaultVariant.sku;
  }

  if (product.brandName) {
    jsonLd.brand = {
      '@type': 'Brand',
      name: product.brandName,
    };
  }

  if (product.reviewCount > 0 && product.averageRating != null) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.averageRating,
      reviewCount: product.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  const reviewEntries = reviews.slice(0, PRODUCT_JSON_LD_REVIEW_LIMIT).map(mapReviewToJsonLd);
  if (reviewEntries.length > 0) {
    jsonLd.review = reviewEntries;
  }

  return jsonLd;
}

/**
 * Who runs the site: legal name, old/alternate names, address, contact and official profiles.
 * Values come from `COMPANY_INFO` (the same source as the footer) so the schema always matches
 * what visitors see. AI assistants use this to tie "Sopet" and the old vetso name to sopet.org.
 */
export function buildOrganizationJsonLd(config: SiteConfig): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${config.baseUrl}/#organization`,
    name: config.siteName,
    legalName: COMPANY_INFO.name,
    alternateName: [...COMPANY_ALTERNATE_NAMES],
    url: config.baseUrl,
    email: COMPANY_INFO.email,
    telephone: COMPANY_PHONE_E164,
    address: {
      '@type': 'PostalAddress',
      ...COMPANY_POSTAL_ADDRESS,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: COMPANY_PHONE_E164,
      email: COMPANY_INFO.email,
      areaServed: 'TH',
      availableLanguage: ['th'],
    },
    sameAs: Object.values(COMPANY_SOCIAL_URLS),
  };
}

export function buildWebSiteJsonLd(config: SiteConfig): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: config.siteName,
    url: config.baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${config.baseUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFaqJsonLd(items: FaqItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

/**
 * The /faq page: a single `@graph` tying the `FAQPage` to the site's `#website` and
 * `#organization` nodes alongside its `BreadcrumbList`.
 */
export function buildFaqPageGraphJsonLd(
  config: SiteConfig,
  page: {
    name: string;
    description: string;
    url: string;
    breadcrumbName: string;
  },
  items: readonly FaqItem[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': `${page.url}#webpage`,
        url: page.url,
        name: `${config.siteName} | ${page.name}`,
        description: page.description,
        inLanguage: 'th',
        isPartOf: {
          '@id': `${config.baseUrl}/#website`,
        },
        about: {
          '@id': `${config.baseUrl}/#organization`,
        },
        mainEntity: items.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${page.url}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'หน้าแรก',
            item: `${config.baseUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: page.breadcrumbName,
            item: page.url,
          },
        ],
      },
    ],
  };
}

export function buildWebPageJsonLd(options: {
  name: string;
  description: string;
  url: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: options.name,
    description: sanitizeMetaDescription(options.description),
    url: options.url,
  };
}

/** The /about page: an `AboutPage` whose main entity is the same Organization node as on home. */
export function buildAboutPageJsonLd(
  config: SiteConfig,
  page: { name: string; description: string; url: string },
): Record<string, unknown> {
  const organization = buildOrganizationJsonLd(config);
  delete organization['@context'];

  return {
    ...buildWebPageJsonLd(page),
    '@type': 'AboutPage',
    inLanguage: 'th',
    mainEntity: {
      ...organization,
      founder: {
        '@type': 'Person',
        name: COMPANY_FOUNDER.name,
        alternateName: COMPANY_FOUNDER.alternateName,
        jobTitle: COMPANY_FOUNDER.jobTitle,
      },
      subjectOf: ABOUT_STORY.flatMap((item) =>
        item.source ? [{ '@type': 'WebPage', url: item.source.href }] : [],
      ),
    },
  };
}

/** The /contact page: a `ContactPage` whose main entity is the same Organization node as on home. */
export function buildContactPageJsonLd(
  config: SiteConfig,
  page: { name: string; description: string; url: string },
): Record<string, unknown> {
  const organization = buildOrganizationJsonLd(config);
  delete organization['@context'];

  const contactPoint = organization.contactPoint as Record<string, unknown>;

  return {
    ...buildWebPageJsonLd(page),
    '@type': 'ContactPage',
    inLanguage: 'th',
    isPartOf: {
      '@id': `${config.baseUrl}/#website`,
    },
    about: {
      '@id': `${config.baseUrl}/#organization`,
    },
    mainEntity: {
      ...organization,
      contactPoint: {
        ...contactPoint,
        url: COMPANY_SOCIAL_URLS.line,
      },
    },
  };
}

export function buildBlogPostingJsonLd(options: {
  title: string;
  description: string;
  url: string;
  coverImageUrl?: string | null;
  publishedAt?: string | Date | null;
  updatedAt?: string | Date | null;
  authorName?: string;
  keywords?: string[];
}): Record<string, unknown> {
  const imageUrl = options.coverImageUrl ? resolveAbsoluteImageUrl(options.coverImageUrl) : null;
  const published =
    options.publishedAt != null ? new Date(options.publishedAt).toISOString() : undefined;
  const modified =
    options.updatedAt != null ? new Date(options.updatedAt).toISOString() : published;

  const { baseUrl, siteName } = getSiteConfig();

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: options.title,
    description: sanitizeMetaDescription(options.description),
    url: options.url,
    inLanguage: 'th',
    publisher: {
      '@type': 'Organization',
      name: siteName || COMPANY_INFO.name,
      url: baseUrl,
    },
    author: {
      '@type': 'Organization',
      name: options.authorName?.trim() || 'Sopet',
    },
  };

  if (options.keywords?.length) {
    jsonLd.keywords = options.keywords.join(', ');
  }

  if (imageUrl) {
    jsonLd.image = [imageUrl];
  }
  if (published) {
    jsonLd.datePublished = published;
  }
  if (modified) {
    jsonLd.dateModified = modified;
  }

  return jsonLd;
}

export function buildCollectionPageJsonLd(options: {
  name: string;
  description: string;
  url: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: options.name,
    description: sanitizeMetaDescription(options.description),
    url: options.url,
  };
}

const CUSTOM_JSON_LD_MAX_BLOCKS = 5;
const CUSTOM_JSON_LD_MAX_DEPTH = 12;
const CUSTOM_JSON_LD_ALLOWED_CONTEXTS = new Set([
  'https://schema.org',
  'https://schema.org/',
  'http://schema.org',
  'http://schema.org/',
]);
const CUSTOM_JSON_LD_ALLOWED_TYPES = new Set(['videoobject', 'itemlist', 'medicalwebpage']);
const CUSTOM_JSON_LD_BLOCKED_TYPES = new Set(['blogposting', 'faqpage', 'breadcrumblist']);
const CUSTOM_JSON_LD_BLOCKED_SCHEMA_KEYS = new Set(['review', 'aggregaterating']);
const CUSTOM_JSON_LD_FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CUSTOM_JSON_LD_FORBIDDEN_NESTED_TYPES = new Set(['review', 'aggregaterating']);
const SCHEMA_ORG_PREFIX_PATTERN = /^(?:https?:\/\/(?:www\.)?schema\.org[/#]|schema:)/i;
const PLACEHOLDER_VIDEO_ID_PATTERN = /\bVIDEO_ID\b/;
const PLACEHOLDER_ITEM_PATH_PATTERN = /path-to-item-\d*/i;
const PLACEHOLDER_THUMBNAIL_PATTERN = /https?:\/\/(?:www\.)?sopet\.org\/images\/thumbnail\.jpg\b/i;
const PLACEHOLDER_EXACT_VALUES = new Set(['หัวข้อบทความ', 'คำอธิบายสั้น']);
const PLACEHOLDER_SUBSTRINGS = ['ระบุโรคหรืออาการ', 'ระบุชื่อสัตวแพทย์ผู้ตรวจ'] as const;
const CUSTOM_JSON_LD_UNSAFE_SCRIPT = /<\/?script|<!--/i;
const CUSTOM_JSON_LD_UNSAFE_SCHEME = /^\s*(?:javascript|vbscript|data):/i;

function normalizeSchemaTerm(raw: string): string {
  return raw.trim().replace(SCHEMA_ORG_PREFIX_PATTERN, '').toLowerCase();
}

function findCustomJsonLdPlaceholder(value: string): string | null {
  const trimmed = value.trim();
  if (PLACEHOLDER_EXACT_VALUES.has(trimmed)) {
    return trimmed;
  }
  for (const token of PLACEHOLDER_SUBSTRINGS) {
    if (trimmed.includes(token)) {
      return token;
    }
  }
  if (PLACEHOLDER_VIDEO_ID_PATTERN.test(trimmed)) {
    return 'VIDEO_ID';
  }
  const itemPathMatch = PLACEHOLDER_ITEM_PATH_PATTERN.exec(trimmed);
  if (itemPathMatch) {
    return itemPathMatch[0];
  }
  if (PLACEHOLDER_THUMBNAIL_PATTERN.test(trimmed)) {
    return 'sopet.org/images/thumbnail.jpg';
  }
  return null;
}

function isPlainJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSafeCustomJsonLdValue(value: unknown, depth = 0): boolean {
  if (depth > CUSTOM_JSON_LD_MAX_DEPTH) {
    return false;
  }

  if (typeof value === 'string') {
    return (
      !CUSTOM_JSON_LD_UNSAFE_SCRIPT.test(value) &&
      !CUSTOM_JSON_LD_UNSAFE_SCHEME.test(value) &&
      findCustomJsonLdPlaceholder(value) === null
    );
  }

  if (Array.isArray(value)) {
    return value.every((entry) => isSafeCustomJsonLdValue(entry, depth + 1));
  }

  if (!isPlainJsonObject(value)) {
    return true;
  }

  if (depth > 0) {
    const rawContext = value['@context'];
    const hasContext =
      rawContext !== undefined &&
      rawContext !== null &&
      !(typeof rawContext === 'string' && !rawContext.trim());
    if (
      hasContext &&
      (typeof rawContext !== 'string' || !CUSTOM_JSON_LD_ALLOWED_CONTEXTS.has(rawContext.trim()))
    ) {
      return false;
    }
  }

  const rawType = value['@type'];
  const nestedTypes =
    typeof rawType === 'string'
      ? [rawType]
      : Array.isArray(rawType)
        ? rawType.filter((entry): entry is string => typeof entry === 'string')
        : [];
  for (const entry of nestedTypes) {
    const normalized = normalizeSchemaTerm(entry);
    if (
      CUSTOM_JSON_LD_FORBIDDEN_NESTED_TYPES.has(normalized) ||
      (depth > 0 && CUSTOM_JSON_LD_BLOCKED_TYPES.has(normalized))
    ) {
      return false;
    }
  }

  for (const [key, nested] of Object.entries(value)) {
    if (CUSTOM_JSON_LD_FORBIDDEN_JSON_KEYS.has(key.toLowerCase())) {
      return false;
    }
    if (CUSTOM_JSON_LD_BLOCKED_SCHEMA_KEYS.has(normalizeSchemaTerm(key))) {
      return false;
    }
    if (!isSafeCustomJsonLdValue(nested, depth + 1)) {
      return false;
    }
  }

  return true;
}

function hasAllowedCustomJsonLdType(item: Record<string, unknown>): boolean {
  const rawType = item['@type'];
  const types =
    typeof rawType === 'string'
      ? [rawType]
      : Array.isArray(rawType) && rawType.length > 0 && rawType.every((t) => typeof t === 'string')
        ? (rawType as string[])
        : null;

  if (!types) {
    return false;
  }

  return types.every((type) => {
    const normalized = normalizeSchemaTerm(type);
    return (
      normalized.length > 0 &&
      !CUSTOM_JSON_LD_BLOCKED_TYPES.has(normalized) &&
      CUSTOM_JSON_LD_ALLOWED_TYPES.has(normalized)
    );
  });
}

export function parseCustomBlogJsonLd(
  raw: string | null | undefined,
): Array<Record<string, unknown>> {
  try {
    if (!raw?.trim()) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    const candidates = Array.isArray(parsed)
      ? parsed.filter(isPlainJsonObject).slice(0, CUSTOM_JSON_LD_MAX_BLOCKS)
      : isPlainJsonObject(parsed)
        ? [parsed]
        : [];

    const safeBlocks: Array<Record<string, unknown>> = [];
    for (const item of candidates) {
      if (!hasAllowedCustomJsonLdType(item)) {
        continue;
      }

      const rawContext = item['@context'];
      const hasContext =
        rawContext !== undefined &&
        rawContext !== null &&
        !(typeof rawContext === 'string' && !rawContext.trim());

      if (
        hasContext &&
        (typeof rawContext !== 'string' || !CUSTOM_JSON_LD_ALLOWED_CONTEXTS.has(rawContext.trim()))
      ) {
        continue;
      }

      if (!isSafeCustomJsonLdValue(item)) {
        continue;
      }

      safeBlocks.push(hasContext ? item : { '@context': 'https://schema.org', ...item });
    }

    return safeBlocks;
  } catch {
    return [];
  }
}
