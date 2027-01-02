import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ABOUT_PAGE, ABOUT_STORY, COMPANY_FOUNDER } from '@/lib/constants/aboutPage';
import { COMPANY_INFO, COMPANY_PHONE_E164 } from '@/lib/constants/companyInfo';
import { COMPANY_STATS } from '@/lib/constants/companyStats';
import { buildAboutPageJsonLd, buildOrganizationJsonLd } from '@/lib/seo/json-ld';
import { AboutPage } from './AboutPage';

const CONFIG = { baseUrl: 'https://sopet.org', siteName: 'Sopet' };

describe('AboutPage', () => {
  it('has one h1 and a heading for every section', () => {
    render(<AboutPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'แพลตฟอร์มยาสัตว์ ที่เริ่มจากบริการปรึกษาสัตวแพทย์ออนไลน์',
    );
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3);
  });

  it('shows the same company details and figures as the footer and the home page', () => {
    render(<AboutPage />);

    expect(screen.getByText(COMPANY_INFO.name)).toBeInTheDocument();
    expect(screen.getByText(COMPANY_FOUNDER.name)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: COMPANY_INFO.phone })).toHaveAttribute(
      'href',
      `tel:${COMPANY_PHONE_E164}`,
    );
    for (const stat of COMPANY_STATS) {
      expect(screen.getByText(stat.label)).toBeInTheDocument();
    }
  });

  it('opens every source of the story safely in a new tab', () => {
    render(<AboutPage />);

    for (const item of ABOUT_STORY) {
      if (!item.source) continue;
      const link = screen.getByRole('link', { name: item.source.label });
      expect(link).toHaveAttribute('href', item.source.href);
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });
});

describe('buildAboutPageJsonLd', () => {
  it('describes the same Organization node as the home page and adds the founder', () => {
    const jsonLd = buildAboutPageJsonLd(CONFIG, {
      name: ABOUT_PAGE.title,
      description: ABOUT_PAGE.description,
      url: 'https://sopet.org/about',
    });
    const organization = jsonLd.mainEntity as Record<string, unknown>;

    expect(jsonLd['@type']).toBe('AboutPage');
    expect(organization['@id']).toBe(buildOrganizationJsonLd(CONFIG)['@id']);
    expect(organization).not.toHaveProperty('@context');
    expect(organization.founder).toMatchObject({ '@type': 'Person', name: COMPANY_FOUNDER.name });
  });
});

describe('ABOUT_PAGE', () => {
  it('keeps the meta description short enough for search results', () => {
    expect(ABOUT_PAGE.description.length).toBeLessThanOrEqual(155);
  });
});
