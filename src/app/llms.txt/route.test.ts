import { afterEach, describe, expect, it, vi } from 'vitest';

const fetchApprovedCategoriesMock = vi.fn();
const fetchBlogPostsMock = vi.fn();

vi.mock('@/lib/seo/fetch', () => ({
  fetchApprovedCategories: (...args: unknown[]) => fetchApprovedCategoriesMock(...args),
  fetchBlogPosts: (...args: unknown[]) => fetchBlogPostsMock(...args),
}));

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { HOME_FAQ_ITEMS } from '@/components/sections/HomeFaqSection/faq-items';
import { COMPANY_INFO, COMPANY_SOCIAL_URLS } from '@/lib/constants/companyInfo';
import { GET, REFUND_POLICY_SUMMARY, revalidate } from './route';

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.unstubAllEnvs();
  fetchApprovedCategoriesMock.mockReset();
  fetchBlogPostsMock.mockReset();
});

function mockEmptyBlogPosts(): void {
  fetchBlogPostsMock.mockResolvedValue({
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
  });
}

describe('llms.txt route', () => {
  it('exports revalidate 86400', () => {
    expect(revalidate).toBe(86400);
  });

  it('returns plain text with live approved category URLs under 10 KB', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');
    vi.stubEnv('NEXT_PUBLIC_SITE_NAME', 'Sopet');
    fetchApprovedCategoriesMock.mockResolvedValue([
      { name: 'Dog Food', slug: 'dog-food' },
      { name: 'Cat Food', slug: 'cat-food' },
    ]);
    mockEmptyBlogPosts();

    const response = await GET();
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/plain');
    expect(response.headers.get('content-type')).toContain('charset=utf-8');

    const absoluteUrls = body.match(/https:\/\/[^\s]+/g) ?? [];
    expect(absoluteUrls.length).toBeGreaterThanOrEqual(5);
    expect(new TextEncoder().encode(body).length).toBeLessThan(10 * 1024);

    expect(body).toContain('https://www.sopet.org/');
    expect(body).toContain('https://www.sopet.org/categories/dog-food');
    expect(body).toContain('https://www.sopet.org/categories/cat-food');
    expect(body).toContain('https://www.sopet.org/policy/privacy-policy');
    expect(body).toContain('https://www.sopet.org/security');
    expect(body).toContain("Each product page includes that product's customer rating and reviews");
  });

  it('omits category lines when the category fetch fails', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');
    fetchApprovedCategoriesMock.mockResolvedValue(null);
    mockEmptyBlogPosts();

    const response = await GET();
    const body = await response.text();

    expect(body).toContain('https://www.sopet.org/');
    expect(body).not.toMatch(/https:\/\/www\.sopet\.org\/categories\/[a-z0-9-]+/);
    expect(body).toContain('Category listing: https://www.sopet.org/categories/{slug}');
    expect(body).toContain('https://www.sopet.org/policy/privacy-policy');
  });

  it('does not expose internal API hosts or localhost backend URLs', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');
    fetchApprovedCategoriesMock.mockResolvedValue([{ name: 'Dog Food', slug: 'dog-food' }]);
    mockEmptyBlogPosts();

    const response = await GET();
    const body = await response.text();

    expect(body).not.toMatch(/\/graphql|localhost:3002|127\.0\.0\.1|:3002/);
  });

  it('states the old vetso name, company contact, home FAQ and refund summary', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://www.sopet.org');
    vi.stubEnv('NEXT_PUBLIC_SITE_NAME', 'Sopet');
    fetchApprovedCategoriesMock.mockResolvedValue([]);
    mockEmptyBlogPosts();

    const body = await (await GET()).text();

    expect(body).toContain('also written SOPet or Vetso');
    expect(body).toContain('used to run at vetso.co');
    expect(body).toContain(`Company: ${COMPANY_INFO.name}`);
    expect(body).toContain(`Phone: ${COMPANY_INFO.phone}`);
    expect(body).toContain(COMPANY_SOCIAL_URLS.line);
    for (const item of HOME_FAQ_ITEMS) {
      // Multi-line answers are flattened to one line in llms.txt.
      expect(body).toContain(item.question);
    }
    for (const line of REFUND_POLICY_SUMMARY) {
      expect(body).toContain(line);
    }
    expect(body).toContain('full policy: https://www.sopet.org/policy/refund-policy');
    expect(new TextEncoder().encode(body).length).toBeLessThan(10 * 1024);
  });

  it('keeps the refund summary in step with the refund policy page', () => {
    const page = readFileSync(
      resolve(process.cwd(), 'src/app/(main)/policy/refund-policy/page.tsx'),
      'utf-8',
    );
    // If the policy page changes these terms, REFUND_POLICY_SUMMARY must be updated too.
    expect(page).toContain('หักค่าการโอน 5% ของยอดชำระ');
    expect(page).toContain('พัสดุที่ยังไม่มีการแกะ');
    expect(page).toContain('สินค้าหมดอายุ');
    expect(page).toContain('ต้องแจ้งผ่านระบบของแพลตฟอร์ม Sopet เท่านั้น');
    expect(page).toContain('ชำรุดมาตั้งแต่ก่อนลูกค้าได้รับ');
    expect(page).toContain('ลูกค้าต้องแจ้งคืนสินค้าภายใน 2 วัน นับจากวันที่ได้รับสินค้า');
    expect(page).toContain('ลูกค้าส่งสินค้าคืนมาที่อยู่ที่แอดมินระบุให้');
    expect(page).toContain('ลูกค้าเป็นผู้จ่ายค่าส่งคืนเอง ส่วนค่าส่วนต่าง ทางแพลตฟอร์มเป็นผู้จ่าย');
    expect(page).toContain('สินค้าที่ลูกค้าแกะแล้วทำชำรุดเอง จะไม่สามารถคืนได้ทุกกรณี');
    expect(page).toContain('ลูกค้าต้องส่งหลักฐาน เช่น รูปถ่ายสินค้า');
    expect(page).toContain('แพลตฟอร์มขอสงวนสิทธิ์ในการพิจารณาและตัดสินใจขั้นสุดท้ายในทุกกรณี');
  });
});
