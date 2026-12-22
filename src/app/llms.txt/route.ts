import { NextResponse } from 'next/server';

import { HOME_FAQ_ITEMS } from '@/components/sections/HomeFaqSection/faq-items';
import {
  COMPANY_ALTERNATE_NAMES,
  COMPANY_INFO,
  COMPANY_SOCIAL_URLS,
} from '@/lib/constants/companyInfo';
import { POLICY_PATHS, REGULATORY_PATHS } from '@/lib/seo/constants';
import { buildBlogPostHref } from '@/lib/routing/blogRoutes';
import { fetchApprovedCategories, fetchBlogPosts } from '@/lib/seo/fetch';
import { getSiteConfig } from '@/lib/seo/metadata';

export const revalidate = 86400;

/**
 * Plain restatement of sections 2–5 of /policy/refund-policy (the shop's 21 Dec 2026 version;
 * keep in sync with that page — route.test.ts checks the page still states each term used here).
 */
export const REFUND_POLICY_SUMMARY = [
  'คืนเงินเต็มจำนวน เมื่อสินค้าชำรุดมาตั้งแต่ก่อนลูกค้าได้รับ มีตำหนิ ใช้งานไม่ได้ ไม่ตรงตามสเปค หรือหมดอายุ ณ วันที่จัดส่ง',
  'คืนสินค้าโดยไม่มีเหตุผล (เช่น เปลี่ยนใจ) คืนเงินโดยหักค่าการโอน 5% ของยอดชำระ และพัสดุต้องยังไม่แกะ',
  'แจ้งคืนภายใน 2 วันนับจากวันที่ได้รับสินค้า ผ่านระบบของแพลตฟอร์ม Sopet เท่านั้น กรณีสินค้าชำรุดหรือหมดอายุต้องส่งหลักฐาน เช่น รูปถ่ายสินค้า',
  'ลูกค้าส่งสินค้าคืนไปที่อยู่ที่แอดมินระบุ และจ่ายค่าส่งคืนเองทั้งกรณีสินค้าชำรุดและเปลี่ยนใจ ส่วนค่าส่วนต่างแพลตฟอร์มเป็นผู้จ่าย',
  'สินค้าที่ลูกค้าแกะแล้วทำชำรุดเอง คืนไม่ได้',
  'แพลตฟอร์มขอสงวนสิทธิ์ในการพิจารณาและตัดสินใจขั้นสุดท้ายในทุกกรณี',
] as const;

function toPlainLine(text: string): string {
  return text.replace(/\s*\n+\s*/g, ' ').trim();
}

async function buildLlmsTxtContent(): Promise<string> {
  const { baseUrl, siteName } = getSiteConfig();

  const [categories, blogConnection] = await Promise.all([
    fetchApprovedCategories(),
    fetchBlogPosts(1, 10),
  ]);
  const categoryLines =
    categories && categories.length > 0
      ? categories
          .map((category) => `- ${category.name}: ${baseUrl}/categories/${category.slug}`)
          .join('\n')
      : '';

  const policyLines = POLICY_PATHS.map(
    (policy) => `- ${policy.title}: ${baseUrl}/policy/${policy.pathSegment}`,
  ).join('\n');

  const regulatoryLines = REGULATORY_PATHS.map(
    (page) => `- ${page.title}: ${baseUrl}${page.path}`,
  ).join('\n');

  const faqLines = HOME_FAQ_ITEMS.map(
    (item) => `- ${toPlainLine(item.question)}: ${toPlainLine(item.answer)}`,
  ).join('\n');

  const refundLines = REFUND_POLICY_SUMMARY.map((line) => `- ${line}`).join('\n');

  const blogLines =
    blogConnection && blogConnection.items.length > 0
      ? blogConnection.items
          .map((post) => `- ${post.title}: ${baseUrl}${buildBlogPostHref(post.slug)}`)
          .join('\n')
      : '';

  return `# ${siteName}

> ${siteName} is Thailand's pet pharmacy marketplace connecting pet owners with approved veterinary hospitals and pet pharmacies.

> ${siteName} helps pet owners compare prices, find discounts, and order pet medicine and supplies from verified sellers across Thailand.

## Name and former domain

- ${siteName} is also written ${COMPANY_ALTERNATE_NAMES.join(' or ')}.
- The store used to run at vetso.co and moved to ${baseUrl} in December 2026. Old vetso.co links redirect to the matching page here, so treat vetso.co as this same store.

## Company and contact

- Company: ${COMPANY_INFO.name}
- Address: ${COMPANY_INFO.address} ${COMPANY_INFO.district}
- Phone: ${COMPANY_INFO.phone}
- Email: ${COMPANY_INFO.email}
- LINE Official Account: ${COMPANY_SOCIAL_URLS.line}
- Facebook: ${COMPANY_SOCIAL_URLS.facebook}
- TikTok: ${COMPANY_SOCIAL_URLS.tiktok}

## Frequently asked questions (Thai)

${faqLines}

## Returns and refunds (summary; full policy: ${baseUrl}/policy/refund-policy)

${refundLines}

## Key URLs

- Home: ${baseUrl}/
- Blog index: ${baseUrl}/blog
${categoryLines}

## Blog (published)

${blogLines || '- (no published posts yet)'}

## Policies

${policyLines}

## Trust and security

${regulatoryLines}

## URL patterns

- Product detail: ${baseUrl}/product/{productSlug}-{storeSlug}
- Category listing: ${baseUrl}/categories/{slug}
- Seller storefront: ${baseUrl}/sellers/{slug}
- Blog post: ${baseUrl}/blog/{slug}
- Policy pages: ${baseUrl}/policy/{slug}

## Notes

- Search, checkout, account, and order-tracking pages are not intended for indexing.
- Product URLs use SEO slugs (\`{productSlug}-{storeSlug}\`); legacy UUID paths redirect permanently.
- Each product page includes that product's customer rating and reviews in structured data.
`;
}

export async function GET(): Promise<NextResponse> {
  const body = await buildLlmsTxtContent();

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
