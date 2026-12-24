import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildAbsoluteUrl,
  buildBlogPostMetadata,
  buildCategoryMetadata,
  buildHomeMetadata,
  buildPageMetadata,
  buildProductMetadata,
  getDefaultOgImageUrl,
  getSiteConfig,
  sanitizeMetaDescription,
  stripHtmlForMeta,
  stripMarkdownForMeta,
  truncateDescription,
} from './metadata';
import {
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
  META_DESCRIPTION_MAX_LENGTH,
} from '@/lib/seo/constants';
import { CATALOG_PRODUCT_ID, sampleProductDetail } from '@/test/mocks/fixtures/catalog';

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.unstubAllEnvs();
});

describe('getSiteConfig', () => {
  it('strips trailing slash from NEXT_PUBLIC_BASE_URL', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org/');
    vi.stubEnv('NEXT_PUBLIC_SITE_NAME', 'SOPET');

    expect(getSiteConfig()).toEqual({
      baseUrl: 'https://www.sopet.org',
      siteName: 'SOPET',
    });
  });

  it('falls back to localhost and Sopet when SEO env vars are unset', () => {
    delete process.env.NEXT_PUBLIC_BASE_URL;
    delete process.env.NEXT_PUBLIC_SITE_NAME;

    expect(getSiteConfig()).toEqual({
      baseUrl: 'http://localhost:3000',
      siteName: 'Sopet',
    });
  });
});

describe('buildAbsoluteUrl', () => {
  it('builds an absolute URL from a pathname using configured base URL', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org/');

    expect(buildAbsoluteUrl('/categories/dog-food')).toBe(
      'https://www.sopet.org/categories/dog-food',
    );
  });
});

describe('buildPageMetadata', () => {
  it('returns canonical and openGraph URLs that match the absolute page URL', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');
    vi.stubEnv('NEXT_PUBLIC_SITE_NAME', 'SOPET');

    const metadata = buildPageMetadata({
      title: 'Dog Food',
      description: 'Shop dog food',
      path: '/categories/dog-food',
    });

    expect(metadata.alternates?.canonical).toBe('https://www.sopet.org/categories/dog-food');
    expect(metadata.openGraph?.url).toBe('https://www.sopet.org/categories/dog-food');
    expect(metadata.openGraph?.images).toEqual([
      { url: 'https://www.sopet.org/og/default-og.jpg' },
    ]);
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['https://www.sopet.org/og/default-og.jpg'],
    });
  });

  it('keeps page robots when SITE_NOINDEX is unset (production)', () => {
    vi.stubEnv('SITE_NOINDEX', '');

    const metadata = buildPageMetadata({
      title: 'Dog Food',
      description: 'Shop dog food',
      path: '/categories/dog-food',
    });

    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it('forces noindex, nofollow on every page when SITE_NOINDEX=true (UAT)', () => {
    vi.stubEnv('SITE_NOINDEX', 'true');

    const metadata = buildPageMetadata({
      title: 'Dog Food',
      description: 'Shop dog food',
      path: '/categories/dog-food',
      robots: { index: true, follow: true },
    });

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('strips HTML tags from description before emitting meta tags', () => {
    const metadata = buildPageMetadata({
      title: 'Product',
      description: '<p><span>อาหารสุนัขคุณภาพสูง สำหรับทุกสายพันธุ์</span></p>',
      path: '/product/abc',
    });

    expect(metadata.description).toBe('อาหารสุนัขคุณภาพสูง สำหรับทุกสายพันธุ์');
    expect(metadata.description).not.toMatch(/[<>]/);
    expect(metadata.openGraph?.description).toBe(metadata.description);
    expect(metadata.twitter?.description).toBe(metadata.description);
  });

  it('does not throw on minimal input', () => {
    expect(() =>
      buildPageMetadata({
        title: 'Minimal',
        description: 'Minimal description',
        path: '/',
      }),
    ).not.toThrow();
  });
});

describe('getDefaultOgImageUrl', () => {
  it('returns an absolute URL for the default OG asset', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    expect(getDefaultOgImageUrl()).toBe('https://www.sopet.org/og/default-og.jpg');
  });
});

describe('buildHomeMetadata', () => {
  it('includes the default OG image on home metadata', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const metadata = buildHomeMetadata();

    expect(metadata.title).toEqual({ absolute: DEFAULT_SITE_TITLE });
    expect(metadata.description).toBe(DEFAULT_SITE_DESCRIPTION);
    expect(metadata.openGraph).toMatchObject({
      title: DEFAULT_SITE_TITLE,
      description: DEFAULT_SITE_DESCRIPTION,
    });
    expect(metadata.openGraph?.images).toEqual([
      { url: 'https://www.sopet.org/og/default-og.jpg' },
    ]);
  });
});

describe('buildProductMetadata', () => {
  it('uses absolute thumbnailUrl for OG and twitter images when present', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const metadata = buildProductMetadata(sampleProductDetail, `/product/${CATALOG_PRODUCT_ID}`);

    expect(metadata.openGraph?.images).toEqual([{ url: sampleProductDetail.thumbnailUrl }]);
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: [sampleProductDetail.thumbnailUrl],
    });
  });

  it('sets noindex,nofollow for published special listing products', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');

    const metadata = buildProductMetadata(
      { ...sampleProductDetail, listingKind: 'special' },
      '/product/regulated-sopet-pet-shop',
    );

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe('truncateDescription', () => {
  it('truncates long text to the default max length', () => {
    const longText = 'a'.repeat(200);

    expect(truncateDescription(longText)).toHaveLength(160);
    expect(
      truncateDescription(longText).endsWith('…') || truncateDescription(longText).length === 160,
    ).toBe(true);
  });

  it('returns an empty string for nullish input', () => {
    expect(truncateDescription(null)).toBe('');
    expect(truncateDescription(undefined)).toBe('');
  });
});

describe('stripMarkdownForMeta', () => {
  it('removes markdown syntax for meta descriptions', () => {
    expect(stripMarkdownForMeta('**Bold** and [link](https://example.com)')).toBe('Bold and link');
  });
});

describe('stripHtmlForMeta', () => {
  it('removes HTML tags and collapses whitespace', () => {
    expect(stripHtmlForMeta('<p><span>ข้อความ</span></p>')).toBe('ข้อความ');
    expect(stripHtmlForMeta('<p>Hello&nbsp;&amp; welcome</p>')).toBe('Hello & welcome');
  });
});

describe('sanitizeMetaDescription', () => {
  it('strips HTML and markdown then truncates to meta max length', () => {
    const html = `<p>${'a'.repeat(200)}</p>`;
    const result = sanitizeMetaDescription(html);

    expect(result).not.toMatch(/[<>]/);
    expect(result.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX_LENGTH);
    expect(result.endsWith('…')).toBe(true);
  });

  it('returns empty string for nullish input', () => {
    expect(sanitizeMetaDescription(null)).toBe('');
    expect(sanitizeMetaDescription(undefined)).toBe('');
  });
});

describe('buildBlogPostMetadata', () => {
  it('falls back to title and excerpt when SEO overrides are empty', () => {
    const metadata = buildBlogPostMetadata({
      title: 'หัวข้อบทความ',
      excerpt: 'คำอธิบายสั้น',
      slug: 'my-post',
    });

    expect(metadata.title).toContain('หัวข้อบทความ');
    expect(metadata.description).toContain('คำอธิบายสั้น');
  });

  it('prefers seoTitle and seoDescription when set', () => {
    const metadata = buildBlogPostMetadata({
      title: 'หัวข้อบทความ',
      excerpt: 'คำอธิบายสั้น',
      slug: 'my-post',
      seoTitle: 'ชื่อ SEO',
      seoDescription: 'เมตาคำอธิบาย',
    });

    expect(metadata.title).toContain('ชื่อ SEO');
    expect(metadata.description).toContain('เมตาคำอธิบาย');
  });
});

describe('buildCategoryMetadata', () => {
  it('uses the generic category description when no approved copy exists', () => {
    const metadata = buildCategoryMetadata('อาหาร', 'อาหาร', true);
    expect(metadata.description).toBe('เลือกซื้ออาหารจากร้านค้าที่ได้รับการอนุมัติบน Sopet');
  });

  it('uses the approved category meta description when provided', () => {
    const metadata = buildCategoryMetadata(
      'กำจัดเห็บหมัด',
      'กำจัดเห็บหมัด',
      true,
      null,
      'ยากำจัดเห็บหมัดของแท้สำหรับสุนัขและแมว',
    );
    expect(metadata.description).toBe('ยากำจัดเห็บหมัดของแท้สำหรับสุนัขและแมว');
  });
});
