import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { COMPANY_INFO, COMPANY_PHONE_E164, COMPANY_SOCIAL_URLS } from '@/lib/constants/companyInfo';
import { CONTACT_PAGE, CONTACT_TRUST_LINKS } from '@/lib/constants/contactPage';
import { buildContactPageJsonLd, buildOrganizationJsonLd } from '@/lib/seo/json-ld';
import { ContactPage } from './ContactPage';

const CONFIG = { baseUrl: 'https://sopet.org', siteName: 'Sopet' };

describe('ContactPage', () => {
  it('has one h1 and a heading for every section', () => {
    render(<ContactPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(CONTACT_PAGE.heading);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3);
  });

  it('shows the same company details, phone, email, and social links as the footer', () => {
    render(<ContactPage />);

    expect(screen.getByText(new RegExp(COMPANY_INFO.name))).toBeInTheDocument();
    const phoneLinks = screen.getAllByRole('link', { name: new RegExp(COMPANY_INFO.phone) });
    expect(phoneLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of phoneLinks) {
      expect(link).toHaveAttribute('href', `tel:${COMPANY_PHONE_E164}`);
    }
    expect(screen.getByText(CONTACT_PAGE.phoneHours)).toBeInTheDocument();

    const mapFrame = screen.getByTitle(`แผนที่ที่ตั้ง ${COMPANY_INFO.name}`);
    expect(mapFrame).toHaveAttribute('src', CONTACT_PAGE.googleMapsEmbedUrl);
    expect(screen.getByRole('link', { name: 'เปิดแผนที่ใน Google Maps' })).toHaveAttribute(
      'href',
      CONTACT_PAGE.googleMapsUrl,
    );

    const emailLinks = screen.getAllByRole('link', { name: new RegExp(COMPANY_INFO.email) });
    expect(emailLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of emailLinks) {
      expect(link).toHaveAttribute('href', `mailto:${COMPANY_INFO.email}`);
    }

    const facebookLink = screen.getByRole('link', { name: 'Facebook' });
    expect(facebookLink).toHaveAttribute('href', COMPANY_SOCIAL_URLS.facebook);
    expect(facebookLink).toHaveAttribute('rel', 'noopener noreferrer');

    const tiktokLink = screen.getByRole('link', { name: 'TikTok' });
    expect(tiktokLink).toHaveAttribute('href', COMPANY_SOCIAL_URLS.tiktok);
    expect(tiktokLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('links to working policy, security, and order tracking routes', () => {
    render(<ContactPage />);

    expect(screen.getByRole('link', { name: 'ติดตามสถานะคำสั่งซื้อ' })).toHaveAttribute(
      'href',
      '/track',
    );
    for (const link of CONTACT_TRUST_LINKS) {
      const elements = screen.getAllByRole('link', { name: link.label });
      expect(elements.length).toBeGreaterThanOrEqual(1);
      expect(elements[0]).toHaveAttribute('href', link.href);
    }
  });
});

describe('buildContactPageJsonLd', () => {
  it('describes a ContactPage pointing to the same Organization node as the home page', () => {
    const jsonLd = buildContactPageJsonLd(CONFIG, {
      name: CONTACT_PAGE.title,
      description: CONTACT_PAGE.description,
      url: 'https://sopet.org/contact',
    });
    const organization = jsonLd.mainEntity as Record<string, unknown>;
    const contactPoint = organization.contactPoint as Record<string, unknown>;

    expect(jsonLd['@type']).toBe('ContactPage');
    expect(jsonLd.inLanguage).toBe('th');
    expect(jsonLd.isPartOf).toEqual({ '@id': 'https://sopet.org/#website' });
    expect(jsonLd.about).toEqual({ '@id': 'https://sopet.org/#organization' });
    expect(organization['@id']).toBe(buildOrganizationJsonLd(CONFIG)['@id']);
    expect(organization).not.toHaveProperty('@context');
    expect(contactPoint.url).toBe(COMPANY_SOCIAL_URLS.line);
  });
});

describe('CONTACT_PAGE', () => {
  it('keeps the meta description short enough for search results', () => {
    expect(CONTACT_PAGE.description.length).toBeLessThanOrEqual(155);
  });
});
