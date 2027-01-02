import { ABOUT_PAGE } from '@/lib/constants/aboutPage';
import { CONTACT_PAGE } from '@/lib/constants/contactPage';
import { FAQ_PAGE } from '@/lib/constants/faqPage';

export const STORE_STATUS_APPROVED = 'approved';
export const PRODUCT_STATUS_PUBLISHED = 'published';

export const DEFAULT_BASE_URL = 'http://localhost:3000';
export const DEFAULT_SITE_NAME = 'Sopet';
export const DEFAULT_DESCRIPTION_MAX_LENGTH = 160;
/** SERP-friendly meta description length (Google typically shows ~155 chars). */
export const META_DESCRIPTION_MAX_LENGTH = 155;

export const DEFAULT_SITE_TITLE_SEGMENT =
  'ยาสัตว์ออนไลน์ ของแท้ Nexgard, Apoquel, Cardisure และอีก 100 แบรนด์';

export const DEFAULT_SITE_TITLE = `${DEFAULT_SITE_NAME} | ${DEFAULT_SITE_TITLE_SEGMENT}`;

export const DEFAULT_SITE_DESCRIPTION =
  'โซเพ็ท สนับสนุนโดยสถาบันนวัตกรรมแห่งจุฬาฯพร้อมปรึกษาสัตวแพทย์ ยาสัตว์ อาหารสัตว์ อาหารเสริม ยาเห็บ ยาหมัด Revolution, Bravecto, Nexgard ส่งด่วน 1-2 วัน ราคาถูกที่สุดในไทย';

/** Default OG image path — TBD-03 placeholder until final creative (task 20). */
export const DEFAULT_OG_IMAGE_PATH = '/og/default-og.jpg';

export const POLICY_PATHS = [
  {
    pathSegment: 'privacy-policy',
    title: 'นโยบายความเป็นส่วนตัว',
    description:
      'วิธีที่ Sopet เก็บรวบรวม ใช้ และปกป้องข้อมูลส่วนบุคคลของคุณ รวมถึงสิทธิ์และช่องทางติดต่อ',
  },
  {
    pathSegment: 'terms-of-service',
    title: 'นโยบายการใช้งาน',
    description:
      'เงื่อนไขการให้บริการ ข้อกำหนดผู้ขายสินค้าสัตว์เลี้ยง และการใช้งานแพลตฟอร์ม Sopet ตามกฎหมายไทย',
  },
  {
    pathSegment: 'refund-policy',
    title: 'นโยบายการคืนเงิน',
    description:
      'เงื่อนไขการคืนเงินและคืนสินค้าสำหรับการสั่งซื้อผ่านแพลตฟอร์ม Sopet รวมถึงกรณีสินค้าชำรุด หมดอายุ และการคืนโดยไม่มีเหตุผล',
  },
] as const;

/** Indexed trust/regulatory pages that are not under /policy/*. */
export const REGULATORY_PATHS = [
  {
    path: ABOUT_PAGE.path,
    title: ABOUT_PAGE.title,
    description: ABOUT_PAGE.description,
  },
  {
    path: FAQ_PAGE.path,
    title: FAQ_PAGE.title,
    description: FAQ_PAGE.description,
  },
  {
    path: CONTACT_PAGE.path,
    title: CONTACT_PAGE.eyebrow,
    description: CONTACT_PAGE.description,
  },
  {
    path: '/security',
    title: 'ศูนย์ความปลอดภัย',
    description:
      'แนวทางที่ Sopet ใช้ปกป้องผู้ซื้อ ผู้ขาย และการชำระเงิน รวมถึงการคุ้มครองข้อมูลส่วนบุคคลและช่องทางรายงานปัญหาด้านความปลอดภัย',
  },
] as const;
