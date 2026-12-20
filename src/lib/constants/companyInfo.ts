/**
 * Company details shown in the site footer and published in Organization JSON-LD.
 * One source so the visible footer and the structured data can never disagree.
 */
export const COMPANY_INFO = {
  name: 'บริษัท เอสโอเพ็ท จำกัด',
  address: 'เลขที่ 17 ซอยสุขุมวิท 35 แขวงคลองตันเหนือ',
  district: 'เขตวัฒนา กรุงเทพมหานคร 10110',
  email: 'sopetofficial@gmail.com',
  phone: '096-876-5031',
  copyright: 'Copyright © 2025 SOpet All right reserved',
} as const;

/** Structured postal address for JSON-LD (same address as `COMPANY_INFO`). */
export const COMPANY_POSTAL_ADDRESS = {
  streetAddress: 'เลขที่ 17 ซอยสุขุมวิท 35 แขวงคลองตันเหนือ',
  addressLocality: 'เขตวัฒนา',
  addressRegion: 'กรุงเทพมหานคร',
  postalCode: '10110',
  addressCountry: 'TH',
} as const;

/** E.164 form of `COMPANY_INFO.phone` for structured data. */
export const COMPANY_PHONE_E164 = '+66968765031';

/** Official social profiles (footer icons + Organization `sameAs`). */
export const COMPANY_SOCIAL_URLS = {
  facebook: 'https://www.facebook.com/sopetofficial',
  line: 'https://line.me/R/ti/p/@131skdjz',
  tiktok: 'https://www.tiktok.com/@sopetofficial.th',
} as const;

/**
 * Other names people and AI assistants use for the store. The shop ran on vetso.co
 * before moving to sopet.org (Dec 2026); listing it links the old name to this site.
 */
export const COMPANY_ALTERNATE_NAMES = ['SOPet', 'Vetso'] as const;
