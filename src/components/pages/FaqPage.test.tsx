import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { COMPANY_SOCIAL_URLS } from '@/lib/constants/companyInfo';
import { FAQ_CATEGORIES, FAQ_ITEMS, FAQ_PAGE } from '@/lib/constants/faqPage';
import { buildFaqPageGraphJsonLd } from '@/lib/seo/json-ld';
import { FaqPage } from './FaqPage';

const CONFIG = { baseUrl: 'https://sopet.org', siteName: 'Sopet' };

describe('FaqPage', () => {
  it('renders one h1, 5 category headings, and the CTA heading', () => {
    render(<FaqPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(FAQ_PAGE.heading);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(FAQ_CATEGORIES.length + 1);
  });

  it('renders all 16 questions and answers verbatim', () => {
    render(<FaqPage />);

    expect(FAQ_CATEGORIES).toHaveLength(5);
    expect(FAQ_ITEMS).toHaveLength(16);

    for (const item of FAQ_ITEMS) {
      expect(screen.getByRole('heading', { level: 3, name: item.question })).toBeInTheDocument();
      expect(screen.getByText(item.answer)).toBeInTheDocument();
    }
  });

  it('links to existing internal pages and opens external links safely', () => {
    render(<FaqPage />);

    const externalLinks = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank');

    expect(externalLinks.length).toBeGreaterThan(0);
    for (const link of externalLinks) {
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    expect(screen.getByRole('link', { name: 'อ่านนโยบายการคืนเงิน' })).toHaveAttribute(
      'href',
      '/policy/refund-policy',
    );
    expect(screen.getByRole('link', { name: 'ศูนย์ความปลอดภัย' })).toHaveAttribute(
      'href',
      '/security',
    );
    expect(screen.getByRole('link', { name: 'นโยบายความเป็นส่วนตัว' })).toHaveAttribute(
      'href',
      '/policy/privacy-policy',
    );
    expect(screen.getByRole('link', { name: 'ติดต่อเรา' })).toHaveAttribute('href', '/contact');
    const trackingLink = screen.getByRole('link', { name: 'ติดตามสถานะคำสั่งซื้อ' });
    expect(trackingLink).toHaveAttribute('href', COMPANY_SOCIAL_URLS.line);
    expect(trackingLink).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('buildFaqPageGraphJsonLd', () => {
  it('emits an @graph with FAQPage (16 matching Q&A) and BreadcrumbList', () => {
    const jsonLd = buildFaqPageGraphJsonLd(
      CONFIG,
      {
        name: FAQ_PAGE.jsonLdName,
        description: FAQ_PAGE.description,
        url: 'https://sopet.org/faq',
        breadcrumbName: FAQ_PAGE.breadcrumbLabel,
      },
      FAQ_ITEMS,
    );

    expect(jsonLd['@context']).toBe('https://schema.org');
    const graph = jsonLd['@graph'] as Array<Record<string, unknown>>;
    expect(graph).toHaveLength(2);

    const faqNode = graph[0];
    expect(faqNode).toMatchObject({
      '@type': 'FAQPage',
      '@id': 'https://sopet.org/faq#webpage',
      url: 'https://sopet.org/faq',
      name: `Sopet | ${FAQ_PAGE.jsonLdName}`,
      description: FAQ_PAGE.description,
      inLanguage: 'th',
      isPartOf: { '@id': 'https://sopet.org/#website' },
      about: { '@id': 'https://sopet.org/#organization' },
    });

    const mainEntity = faqNode.mainEntity as Array<{
      '@type': string;
      name: string;
      acceptedAnswer: { '@type': string; text: string };
    }>;
    expect(mainEntity).toHaveLength(16);
    FAQ_ITEMS.forEach((item, index) => {
      expect(mainEntity[index]).toEqual({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      });
    });

    const breadcrumbNode = graph[1];
    expect(breadcrumbNode).toEqual({
      '@type': 'BreadcrumbList',
      '@id': 'https://sopet.org/faq#breadcrumb',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'หน้าแรก',
          item: 'https://sopet.org/',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'คำถามที่พบบ่อย',
          item: 'https://sopet.org/faq',
        },
      ],
    });
  });
});

describe('FAQ_PAGE', () => {
  it('keeps the meta description within the SERP limit', () => {
    expect(FAQ_PAGE.description.length).toBeLessThanOrEqual(155);
  });
});
