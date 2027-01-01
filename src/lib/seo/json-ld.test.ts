import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { COMPANY_INFO, COMPANY_PHONE_E164 } from '@/lib/constants/companyInfo';
import {
  sampleProductDetail,
  sampleProductReview,
  sampleProductReviewWithReply,
} from '@/test/mocks/fixtures/catalog';
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildProductJsonLd,
  buildWebPageJsonLd,
  buildWebSiteJsonLd,
  getDefaultOfferPrice,
  mapAvailability,
  parseCustomBlogJsonLd,
  PRODUCT_JSON_LD_REVIEW_LIMIT,
} from './json-ld';

describe('getDefaultOfferPrice', () => {
  // AC: Product JSON-LD price matches basePrice when no variants (AC-012, AC-013)
  // Behavior: Product without variants → getDefaultOfferPrice → basePrice
  // @category: core-functionality
  // @lane: unit
  // @dependency: sampleProductDetail fixture
  // ROI: 92 (BV:9 × Freq:9 + Legal:0 + Defect:9)
  it('returns basePrice when no variants exist', () => {
    expect(getDefaultOfferPrice(sampleProductDetail)).toBe(sampleProductDetail.basePrice);
  });

  // AC: Product JSON-LD price matches cheapest in-stock variant when variants exist
  // Behavior: Product with variants → getDefaultOfferPrice → cheapest in-stock price (not basePrice)
  // @category: core-functionality
  // @lane: unit
  // @dependency: inline variant fixture
  // ROI: 91 (BV:9 × Freq:9 + Legal:0 + Defect:8)
  it('returns the cheapest in-stock variant price when variants exist', () => {
    const productWithVariants = {
      ...sampleProductDetail,
      basePrice: 500,
      variants: [
        {
          id: 'v1',
          sku: 'SKU-1',
          price: 800,
          compareAtPrice: null,
          stockQuantity: 10,
          optionsJson: null,
        },
        {
          id: 'v2',
          sku: 'SKU-2',
          price: 750,
          compareAtPrice: null,
          stockQuantity: 5,
          optionsJson: null,
        },
        {
          id: 'v3',
          sku: 'SKU-3',
          price: 700,
          compareAtPrice: null,
          stockQuantity: 0,
          optionsJson: null,
        },
      ],
    };

    expect(getDefaultOfferPrice(productWithVariants)).toBe(750);
  });
});

describe('mapAvailability', () => {
  // AC: Product JSON-LD offers.availability reflects in-stock inventory
  // Behavior: stockQuantity > 0 → schema.org/InStock URL
  // @category: core-functionality
  // @lane: unit
  // @dependency: none
  // ROI: 70 (BV:7 × Freq:8 + Legal:0 + Defect:6)
  it('returns InStock when stock quantity is greater than zero', () => {
    expect(mapAvailability(5)).toBe('https://schema.org/InStock');
  });

  // AC: Product JSON-LD offers.availability reflects out-of-stock inventory
  // Behavior: stockQuantity === 0 → schema.org/OutOfStock URL
  // @category: core-functionality
  // @lane: unit
  // @dependency: none
  // ROI: 70 (BV:7 × Freq:8 + Legal:0 + Defect:6)
  it('returns OutOfStock when stock quantity is zero', () => {
    expect(mapAvailability(0)).toBe('https://schema.org/OutOfStock');
  });
});

describe('buildProductJsonLd', () => {
  // AC: Product JSON-LD includes THB currency and correct default price (AC-012, AC-013)
  // Behavior: buildProductJsonLd(fixture) → @type Product, name matches fixture, offers.priceCurrency THB, offers.price === getDefaultOfferPrice
  // @category: core-functionality
  // @lane: unit
  // @dependency: sampleProductDetail fixture, NEXT_PUBLIC_BASE_URL stub
  // ROI: 95 (BV:10 × Freq:9 + Legal:0 + Defect:9)
  it('builds Product schema with THB offers matching getDefaultOfferPrice', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const jsonLd = buildProductJsonLd(sampleProductDetail, pageUrl);

    expect(jsonLd['@type']).toBe('Product');
    expect(jsonLd.name).toBe(sampleProductDetail.name);
    expect(jsonLd.offers).toMatchObject({
      priceCurrency: 'THB',
      price: getDefaultOfferPrice(sampleProductDetail),
      seller: {
        '@type': 'Organization',
        name: sampleProductDetail.store.name,
        url: 'https://www.sopet.org/sellers/sopet-pet-shop',
      },
    });
    expect(jsonLd.brand).toEqual({
      '@type': 'Brand',
      name: 'Premium Pet',
    });
    expect(jsonLd.aggregateRating).toEqual({
      '@type': 'AggregateRating',
      ratingValue: sampleProductDetail.averageRating,
      reviewCount: sampleProductDetail.reviewCount,
      bestRating: 5,
      worstRating: 1,
    });
  });

  it('strips HTML tags from product description in JSON-LD', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const productWithHtml = {
      ...sampleProductDetail,
      description: '<p><span>High quality dog food</span></p>',
    };
    const jsonLd = buildProductJsonLd(productWithHtml, 'https://www.sopet.org/product/prod-001');

    expect(jsonLd.description).toBe('High quality dog food');
    expect(String(jsonLd.description)).not.toMatch(/[<>]/);
  });

  it('includes up to four Review entries from the server review list', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const reviews = [
      sampleProductReview,
      sampleProductReviewWithReply,
      { ...sampleProductReview, id: 'review-3', rating: 4, comment: 'Good' },
      { ...sampleProductReview, id: 'review-4', rating: 3, comment: 'OK' },
      { ...sampleProductReview, id: 'review-5', rating: 5, comment: 'Extra' },
    ];
    const jsonLd = buildProductJsonLd(sampleProductDetail, pageUrl, reviews);
    const reviewEntries = jsonLd.review as Array<Record<string, unknown>>;

    expect(reviewEntries).toHaveLength(PRODUCT_JSON_LD_REVIEW_LIMIT);
    expect(reviewEntries[0]).toMatchObject({
      '@type': 'Review',
      author: { '@type': 'Person', name: sampleProductReview.customerName },
      datePublished: sampleProductReview.createdAt,
      reviewBody: sampleProductReview.comment,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: sampleProductReview.rating,
        bestRating: 5,
        worstRating: 1,
      },
    });
  });

  it('omits aggregateRating and review when the product has no reviews', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const unreviewed = { ...sampleProductDetail, averageRating: 0, reviewCount: 0 };
    const jsonLd = buildProductJsonLd(unreviewed, pageUrl, []);

    expect(jsonLd.aggregateRating).toBeUndefined();
    expect(jsonLd.review).toBeUndefined();
  });

  it('omits offers when price is zero', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const freeProduct = { ...sampleProductDetail, basePrice: 0 };
    const jsonLd = buildProductJsonLd(freeProduct, pageUrl);

    expect(jsonLd['@type']).toBe('Product');
    expect(jsonLd.offers).toBeUndefined();
  });

  it('resolves relative product image URLs to absolute URLs', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const productWithRelativeImage = {
      ...sampleProductDetail,
      thumbnailUrl: '/images/dog-food.jpg',
      images: [
        {
          id: 'img-alt-1',
          imageUrl: '/images/dog-food-alt.jpg',
          isThumbnail: false,
          sortOrder: 1,
        },
      ],
    };
    const jsonLd = buildProductJsonLd(productWithRelativeImage, pageUrl);

    expect(jsonLd.image).toEqual([
      'https://www.sopet.org/images/dog-food.jpg',
      'https://www.sopet.org/images/dog-food-alt.jpg',
    ]);
  });

  it('uses the default variant SKU instead of the first variant', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const productWithVariants = {
      ...sampleProductDetail,
      variants: [
        {
          id: 'v1',
          sku: 'SKU-EXPENSIVE',
          price: 900,
          compareAtPrice: null,
          stockQuantity: 10,
          optionsJson: null,
        },
        {
          id: 'v2',
          sku: 'SKU-DEFAULT',
          price: 750,
          compareAtPrice: null,
          stockQuantity: 5,
          optionsJson: null,
        },
      ],
    };
    const jsonLd = buildProductJsonLd(productWithVariants, pageUrl);

    expect(jsonLd.sku).toBe('SKU-DEFAULT');
  });
});

describe('buildProductJsonLd shipping and returns', () => {
  const pageUrl = 'https://www.sopet.org/product/prod-001';
  // The option as the shop has it in production (22 Dec 2026).
  const emsOption = {
    name: 'ส่งด่วน EMS/ Flash (ถึงภายใน 1-2 วัน)',
    description:
      'ถึงภายใน 1-2 วัน (ไม่รวมวันส่งสู่ขนส่ง)\n*โดยปกติวันอาทิตย์ทางไปรษณีย์สาขาปิดทำการ จะมีการจัดส่งเป็นวันจันทร์แทน',
    price: 35,
    isActive: true,
  };

  function offerWith(options?: Parameters<typeof buildProductJsonLd>[3]) {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');
    return buildProductJsonLd(sampleProductDetail, pageUrl, [], options).offers as Record<
      string,
      unknown
    >;
  }

  it('publishes the delivery fee and transit days of the active shipping option', () => {
    expect(offerWith([emsOption]).shippingDetails).toEqual([
      {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: 35, currency: 'THB' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'TH' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 2, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' },
        },
      },
    ]);
  });

  it('lists every active option, keeps free delivery as 0 and skips switched-off options', () => {
    const details = offerWith([
      emsOption,
      { name: 'ส่งฟรี', description: null, price: 0, isActive: true },
      { name: 'ส่งแบบเก่า', price: 99, isActive: false },
    ]).shippingDetails as Array<{ shippingRate: { value: number } }>;

    expect(details.map((entry) => entry.shippingRate.value)).toEqual([35, 0]);
  });

  it.each([
    ['รับที่ร้าน', null],
    ['ลูกค้ามารับเอง', null],
    ['รับสินค้าเอง', null],
    ['Grab', 'เฉพาะกรุงเทพ'],
  ])('does not publish "%s" (%s) as delivery to all of Thailand', (name, description) => {
    expect(offerWith([{ name, description, price: 0, isActive: true }])).not.toHaveProperty(
      'shippingDetails',
    );
  });

  it('keeps home delivery whose text mentions the receiver', () => {
    const details = offerWith([
      { name: 'EMS', description: 'ส่งถึงมือผู้รับที่บ้าน', price: 35, isActive: true },
    ]).shippingDetails as Array<{ shippingRate: { value: number } }>;

    expect(details.map((entry) => entry.shippingRate.value)).toEqual([35]);
  });

  it('reads the days from the description when the name has none', () => {
    const [details] = offerWith([
      { name: 'EMS', description: 'ถึงภายใน 2 – 3 วัน', price: 35, isActive: true },
    ]).shippingDetails as Array<{ deliveryTime: { transitTime: Record<string, unknown> } }>;

    expect(details.deliveryTime.transitTime).toMatchObject({ minValue: 2, maxValue: 3 });
  });

  it.each([
    'EMS',
    'EMS ภายใน 2 วัน',
    'EMS 3-5 วันทำการ',
    'EMS 3-5 วัน ทำการ',
    'EMS 10-15 วันทำการ',
    'EMS 3-5 วัน (ไม่นับเสาร์-อาทิตย์)',
    'เตรียมสินค้า 1-2 วัน',
    'กรุงเทพ 1-2 วัน ต่างจังหวัด 3-5 วัน',
    'EMS 1.5-2 วัน',
    'EMS 5-2 วัน',
  ])('does not guess a delivery time from "%s"', (name) => {
    const [details] = offerWith([{ name, price: 35, isActive: true }]).shippingDetails as Array<
      Record<string, unknown>
    >;

    expect(details.shippingRate).toMatchObject({ value: 35 });
    expect(details).not.toHaveProperty('deliveryTime');
  });

  it('leaves shipping out, but keeps the return policy, when options are unavailable', () => {
    const offer = offerWith();

    expect(offer).not.toHaveProperty('shippingDetails');
    expect(offer.hasMerchantReturnPolicy).toEqual({
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'TH',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 2,
      returnMethod: 'https://schema.org/ReturnByMail',
      returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
      merchantReturnLink: 'https://www.sopet.org/policy/refund-policy',
    });
  });

  it('keeps the return terms in step with the refund policy page', () => {
    const page = readFileSync(
      resolve(process.cwd(), 'src/app/(main)/policy/refund-policy/page.tsx'),
      'utf-8',
    );
    // If the policy page changes these terms, buildReturnPolicyJsonLd must be updated too.
    expect(page).toContain('นโยบายการคืนสินค้านี้ใช้กับการสั่งซื้อสินค้าทุกรายการ');
    expect(page).toContain('ลูกค้าต้องแจ้งคืนสินค้าภายใน 2 วัน นับจากวันที่ได้รับสินค้า');
    expect(page).toContain('ลูกค้าส่งสินค้าคืนมาที่อยู่ที่แอดมินระบุให้');
    expect(page).toContain('ทั้งกรณีสินค้าชำรุด และกรณีเปลี่ยนใจ ลูกค้าเป็นผู้จ่ายค่าส่งคืนเอง');
    // Why `restockingFee` is left out: the fee applies to change-of-mind returns only.
    expect(page).toContain('กรณีคืนสินค้าโดยไม่มีเหตุผล (หักค่าการโอนเงิน 5%)');
    expect(page).toContain('พัสดุที่ยังไม่มีการแกะ');
  });
});

describe('buildFaqJsonLd', () => {
  it('builds FAQPage schema from FAQ items', () => {
    const jsonLd = buildFaqJsonLd([
      { question: 'ของแท้ไหม', answer: 'ยาและสินค้าของเรามาจากรพ.ที่จดทะเบียนถูกต้อง' },
    ]);

    expect(jsonLd['@type']).toBe('FAQPage');
    expect(jsonLd.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'ของแท้ไหม',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'ยาและสินค้าของเรามาจากรพ.ที่จดทะเบียนถูกต้อง',
        },
      },
    ]);
  });
});

describe('buildBlogPostingJsonLd', () => {
  it('builds BlogPosting schema with headline and publisher', () => {
    const jsonLd = buildBlogPostingJsonLd({
      title: 'ยาหมัดสำหรับสุนัข',
      description: 'สรุปสั้นเกี่ยวกับยาหมัด',
      url: 'https://www.sopet.org/blog/flea-dog',
      coverImageUrl: 'https://cdn.example/blog/cover.webp',
      publishedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });

    expect(jsonLd['@type']).toBe('BlogPosting');
    expect(jsonLd.headline).toBe('ยาหมัดสำหรับสุนัข');
    expect(jsonLd.image).toEqual(['https://cdn.example/blog/cover.webp']);
    expect(jsonLd.datePublished).toBe('2026-01-01T00:00:00.000Z');
    expect(jsonLd.dateModified).toBe('2026-01-02T00:00:00.000Z');
  });

  it('includes Sopet author and merged keywords', () => {
    const jsonLd = buildBlogPostingJsonLd({
      title: 'หัวข้อบทความ',
      description: 'คำอธิบาย',
      url: 'https://www.sopet.org/blog/post',
      authorName: 'Sopet',
      keywords: ['สุนัข', 'ยาหมัด'],
    });

    expect(jsonLd.author).toEqual({
      '@type': 'Organization',
      name: 'Sopet',
    });
    expect(jsonLd.keywords).toBe('สุนัข, ยาหมัด');
  });
});

describe('buildWebPageJsonLd', () => {
  it('builds WebPage schema for policy and regulatory pages', () => {
    const jsonLd = buildWebPageJsonLd({
      name: 'นโยบายความเป็นส่วนตัว',
      description: 'วิธีที่ Sopet เก็บรวบรวม ใช้ และปกป้องข้อมูลส่วนบุคคลของคุณ',
      url: 'https://www.sopet.org/policy/privacy-policy',
    });

    expect(jsonLd).toEqual({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'นโยบายความเป็นส่วนตัว',
      description: 'วิธีที่ Sopet เก็บรวบรวม ใช้ และปกป้องข้อมูลส่วนบุคคลของคุณ',
      url: 'https://www.sopet.org/policy/privacy-policy',
    });
  });
});

describe('buildCollectionPageJsonLd', () => {
  it('builds CollectionPage schema for category listings', () => {
    const jsonLd = buildCollectionPageJsonLd({
      name: 'Dog Food',
      description: 'เลือกซื้อDog Foodจากร้านค้าที่ได้รับการอนุมัติบน Sopet',
      url: 'https://www.sopet.org/categories/dog-food',
    });

    expect(jsonLd['@type']).toBe('CollectionPage');
    expect(jsonLd.name).toBe('Dog Food');
    expect(jsonLd.url).toBe('https://www.sopet.org/categories/dog-food');
  });
});

describe('buildOrganizationJsonLd', () => {
  // AC: Organization JSON-LD built from site config
  // Behavior: buildOrganizationJsonLd(config) → @type Organization with name and url
  // @category: core-functionality
  // @lane: unit
  // @dependency: inline site config
  // ROI: 65 (BV:6 × Freq:8 + Legal:0 + Defect:6)
  it('builds Organization schema from site config', () => {
    const config = { baseUrl: 'https://www.sopet.org', siteName: 'SOPET' };
    const jsonLd = buildOrganizationJsonLd(config);

    expect(jsonLd['@type']).toBe('Organization');
    expect(jsonLd.name).toBe('SOPET');
    expect(jsonLd.url).toBe('https://www.sopet.org');
  });

  it('publishes the same company details as the footer, plus the old vetso name', () => {
    const config = { baseUrl: 'https://www.sopet.org', siteName: 'Sopet' };
    const jsonLd = buildOrganizationJsonLd(config);

    expect(jsonLd['@id']).toBe('https://www.sopet.org/#organization');
    expect(jsonLd.legalName).toBe(COMPANY_INFO.name);
    expect(jsonLd.alternateName).toEqual(['SOPet', 'Vetso']);
    expect(jsonLd.email).toBe(COMPANY_INFO.email);
    expect(jsonLd.telephone).toBe('+66968765031');
    expect(jsonLd.address).toEqual({
      '@type': 'PostalAddress',
      streetAddress: 'เลขที่ 17 ซอยสุขุมวิท 35 แขวงคลองตันเหนือ',
      addressLocality: 'เขตวัฒนา',
      addressRegion: 'กรุงเทพมหานคร',
      postalCode: '10110',
      addressCountry: 'TH',
    });
    expect(jsonLd.contactPoint).toMatchObject({
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: '+66968765031',
    });
    expect(jsonLd.sameAs).toEqual([
      'https://www.facebook.com/sopetofficial',
      'https://line.me/R/ti/p/@sopet',
      'https://www.tiktok.com/@sopetofficial.th',
    ]);
  });

  it('keeps the JSON-LD phone in step with the footer phone', () => {
    // Footer shows 096-876-5031; E.164 drops the leading 0 and adds +66.
    expect(COMPANY_PHONE_E164).toBe(`+66${COMPANY_INFO.phone.replace(/-/g, '').slice(1)}`);
  });
});

describe('buildWebSiteJsonLd', () => {
  it('builds WebSite schema with SearchAction targeting site search', () => {
    const config = { baseUrl: 'https://www.sopet.org', siteName: 'SOPET' };
    const jsonLd = buildWebSiteJsonLd(config);
    const potentialAction = jsonLd.potentialAction as Record<string, unknown>;
    const target = potentialAction.target as Record<string, unknown>;

    expect(jsonLd['@type']).toBe('WebSite');
    expect(jsonLd.name).toBe('SOPET');
    expect(jsonLd.url).toBe('https://www.sopet.org');
    expect(potentialAction['@type']).toBe('SearchAction');
    expect(target.urlTemplate).toBe('https://www.sopet.org/search?q={search_term_string}');
  });
});

describe('buildBreadcrumbJsonLd', () => {
  // AC: BreadcrumbList JSON-LD uses absolute item URLs
  // Behavior: buildBreadcrumbJsonLd(items) → BreadcrumbList with position, name, item per entry
  // @category: core-functionality
  // @lane: unit
  // @dependency: inline breadcrumb items
  // ROI: 68 (BV:7 × Freq:8 + Legal:0 + Defect:6)
  it('builds BreadcrumbList with absolute item URLs', () => {
    const items = [
      { name: 'หน้าแรก', url: 'https://www.sopet.org/' },
      { name: 'Dog Food', url: 'https://www.sopet.org/categories/dog-food' },
    ];

    const jsonLd = buildBreadcrumbJsonLd(items);

    expect(jsonLd['@type']).toBe('BreadcrumbList');
    const itemListElement = jsonLd.itemListElement as Array<Record<string, unknown>>;
    expect(itemListElement).toHaveLength(2);
    expect(itemListElement[0]).toMatchObject({
      position: 1,
      name: 'หน้าแรก',
      item: 'https://www.sopet.org/',
    });
  });
});

describe('JsonLdScript', () => {
  // AC: Product JSON-LD roundtrip — script content parses to offers matching getDefaultOfferPrice (AC-012, AC-013)
  // Behavior: buildProductJsonLd → JsonLdScript render → JSON.parse script innerHTML → offers.price and priceCurrency THB
  // @category: core-functionality
  // @lane: unit
  // @dependency: JsonLdScript, buildProductJsonLd, sampleProductDetail fixture
  // ROI: 94 (BV:10 × Freq:9 + Legal:0 + Defect:8)
  it('renders valid JSON-LD script for product payload', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const pageUrl = 'https://www.sopet.org/product/prod-001';
    const payload = buildProductJsonLd(sampleProductDetail, pageUrl);

    const { container } = render(createElement(JsonLdScript, { data: payload }));
    const script = container.querySelector('script[type="application/ld+json"]');

    expect(script).not.toBeNull();

    const parsed = JSON.parse(script?.innerHTML ?? '{}');
    expect(parsed.offers.price).toBe(getDefaultOfferPrice(sampleProductDetail));
    expect(parsed.offers.priceCurrency).toBe('THB');
  });

  // AC: Null product produces no JSON-LD script (empty input failure mode)
  // Behavior: JsonLdScript data=null → no script element rendered
  // @category: core-functionality
  // @lane: unit
  // @dependency: JsonLdScript
  // ROI: 86 (BV:8 × Freq:9 + Legal:0 + Defect:8)
  it('renders nothing when data is null', () => {
    const { container } = render(createElement(JsonLdScript, { data: null }));

    expect(container.querySelector('script')).toBeNull();
  });

  // AC: Undefined payload produces no JSON-LD script (empty input failure mode)
  // Behavior: JsonLdScript data=undefined → no script element rendered
  // @category: core-functionality
  // @lane: unit
  // @dependency: JsonLdScript
  // ROI: 84 (BV:8 × Freq:8 + Legal:0 + Defect:8)
  it('renders nothing when data is undefined', () => {
    const { container } = render(createElement(JsonLdScript, { data: undefined }));

    expect(container.querySelector('script')).toBeNull();
  });

  // AC: Empty object payload produces no JSON-LD script (empty input failure mode)
  // Behavior: JsonLdScript data={} → no script element rendered
  // @category: core-functionality
  // @lane: unit
  // @dependency: JsonLdScript
  // ROI: 83 (BV:8 × Freq:8 + Legal:0 + Defect:7)
  it('renders nothing when data is an empty object', () => {
    const { container } = render(createElement(JsonLdScript, { data: {} }));

    expect(container.querySelector('script')).toBeNull();
  });

  // AC: Empty array payload produces no JSON-LD script (empty input failure mode)
  // Behavior: JsonLdScript data=[] → no script element rendered
  // @category: core-functionality
  // @lane: unit
  // @dependency: JsonLdScript
  // ROI: 83 (BV:8 × Freq:8 + Legal:0 + Defect:7)
  it('renders nothing when data is an empty array', () => {
    const { container } = render(createElement(JsonLdScript, { data: [] }));

    expect(container.querySelector('script')).toBeNull();
  });

  it('neutralizes </script> payloads in product name within rendered script innerHTML', () => {
    const maliciousName = 'Evil Product</script><script>alert("xss")</script>';
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: maliciousName,
    };

    const { container } = render(createElement(JsonLdScript, { data: payload }));
    const script = container.querySelector('script[type="application/ld+json"]');

    expect(script).not.toBeNull();
    expect(script?.innerHTML).not.toContain('</script>');
    expect(script?.innerHTML).toContain('\\u003c/script>');

    const parsed = JSON.parse(script?.innerHTML ?? '{}');
    expect(parsed.name).toBe(maliciousName);
  });
});

describe('parseCustomBlogJsonLd', () => {
  it('returns empty array for empty or null input', () => {
    expect(parseCustomBlogJsonLd(null)).toEqual([]);
    expect(parseCustomBlogJsonLd(undefined)).toEqual([]);
    expect(parseCustomBlogJsonLd('')).toEqual([]);
    expect(parseCustomBlogJsonLd('   ')).toEqual([]);
  });

  it('wraps a single object in an array and adds default @context when missing', () => {
    expect(parseCustomBlogJsonLd(JSON.stringify({ '@type': 'VideoObject', name: 'Clip' }))).toEqual(
      [{ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Clip' }],
    );
  });

  it('preserves existing @context and filters invalid entries from arrays', () => {
    const raw = JSON.stringify([
      { '@context': 'https://schema.org/', '@type': 'ItemList', itemListElement: [] },
      'invalid-string',
      null,
      { '@type': 'MedicalWebPage', name: 'Guide' },
    ]);

    expect(parseCustomBlogJsonLd(raw)).toEqual([
      { '@context': 'https://schema.org/', '@type': 'ItemList', itemListElement: [] },
      { '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: 'Guide' },
    ]);
  });

  it('returns empty array for malformed JSON or non-object root', () => {
    expect(parseCustomBlogJsonLd('{broken json')).toEqual([]);
    expect(parseCustomBlogJsonLd('"plain string"')).toEqual([]);
    expect(parseCustomBlogJsonLd('123')).toEqual([]);
    expect(parseCustomBlogJsonLd('null')).toEqual([]);
  });

  it('drops unsafe or disallowed blocks while keeping valid sibling blocks', () => {
    const raw = JSON.stringify([
      { '@type': 'BlogPosting', headline: 'Blocked system type' },
      { '@type': 'Product', name: 'Unsupported type' },
      { '@type': 'VideoObject', name: 'Bad review', review: { author: 'A' } },
      {
        '@type': 'ItemList',
        itemListElement: [{ item: { aggregateRating: { ratingValue: 5 } } }],
      },
      { '@type': 'VideoObject', contentUrl: 'javascript:alert(1)' },
      { '@type': 'VideoObject', name: 'Safe </script><script>alert(1)</script>' },
      { '@context': 'https://evil.example/ctx', '@type': 'MedicalWebPage', name: 'Bad ctx' },
      { '@type': 'MedicalWebPage', name: 'Safe guide' },
    ]);

    expect(parseCustomBlogJsonLd(raw)).toEqual([]);

    const mixedWithinCap = JSON.stringify([
      { '@type': 'BlogPosting', headline: 'Blocked system type' },
      { '@type': 'VideoObject', contentUrl: 'javascript:alert(1)' },
      { '@type': 'MedicalWebPage', name: 'Safe guide' },
    ]);
    expect(parseCustomBlogJsonLd(mixedWithinCap)).toEqual([
      { '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: 'Safe guide' },
    ]);
  });

  it('drops nested disallowed types, schema.org-prefixed forbidden terms, invalid nested @context, and placeholders', () => {
    const nestedDisallowed = JSON.stringify([
      { '@type': 'MedicalWebPage', hasPart: { '@type': 'FAQPage', mainEntity: [] } },
      { '@type': 'MedicalWebPage', '@graph': [{ '@type': 'https://schema.org/FAQPage' }] },
      {
        '@type': 'VideoObject',
        'https://schema.org/aggregateRating': { ratingValue: 5 },
      },
      { '@type': 'VideoObject', 'schema:review': { author: 'A' } },
      {
        '@type': 'MedicalWebPage',
        hasPart: { '@context': { x: 'https://schema.org/' }, '@type': 'Thing' },
      },
    ]);
    expect(parseCustomBlogJsonLd(nestedDisallowed)).toEqual([]);

    const placeholders = JSON.stringify([
      { '@type': 'VideoObject', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID' },
      {
        '@type': 'ItemList',
        itemListElement: [{ '@type': 'ListItem', url: 'https://sopet.org/path-to-item-1' }],
      },
      {
        '@type': 'MedicalWebPage',
        about: { '@type': 'MedicalCondition', name: 'ระบุโรคหรืออาการ' },
      },
      {
        '@type': 'MedicalWebPage',
        reviewedBy: { '@type': 'Person', name: 'ระบุชื่อสัตวแพทย์ผู้ตรวจ' },
      },
      { '@type': 'https://schema.org/VideoObject', name: 'Valid prefixed video' },
    ]);
    expect(parseCustomBlogJsonLd(placeholders)).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'https://schema.org/VideoObject',
        name: 'Valid prefixed video',
      },
    ]);
  });
});
