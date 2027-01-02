import { COMPANY_INFO, COMPANY_SOCIAL_URLS } from '@/lib/constants/companyInfo';

/**
 * Copy and metadata for the /contact page. Every fact (company name, address, phone,
 * email, social URLs, return window, cut-off) matches the footer, `COMPANY_INFO`, and
 * the published refund policy. Phone business hours are omitted until confirmed.
 */
export const CONTACT_PAGE = {
  path: '/contact',
  title: 'ติดต่อเรา สอบถามยาสัตว์ ปรึกษาแอดมิน และติดตามออเดอร์',
  description:
    'ติดต่อทีมแอดมิน Sopet ผ่าน LINE OA @sopet แชทสดบนเว็บ โทร 096-876-5031 หรืออีเมล sopetofficial@gmail.com พร้อมที่อยู่บริษัท เอสโอเพ็ท จำกัด',
  eyebrow: 'ติดต่อเรา',
  heading: 'ติดต่อเรา ทีมแอดมิน Sopet พร้อมช่วยดูแลทุกออเดอร์และให้คำแนะนำการใช้ยาสัตว์เลี้ยง',
  lead: 'ติดต่อทีม Sopet เพื่อสอบถามยาสัตว์ของแท้ เช็คสต็อก ปรึกษาขนาดยาและสูตรอาหาร ติดตามพัสดุ หรือแจ้งคืนสินค้าได้ผ่าน LINE OA @sopet ปุ่มแชทสดมุมขวาล่าง โทร 096-876-5031 และอีเมล sopetofficial@gmail.com โดยลูกค้า Sopet สอบถามคำแนะนำการดูแลและติดตามการใช้ยาได้ตลอด 24 ชั่วโมง',
  lineHandle: '@sopet',
  lineUrl: COMPANY_SOCIAL_URLS.line,
  email: COMPANY_INFO.email,
  phone: COMPANY_INFO.phone,
  phoneHours: 'ทุกวัน 09:00-18:00 นาฬิกา',
  googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${COMPANY_INFO.address} ${COMPANY_INFO.district}`)}`,
  googleMapsEmbedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(`${COMPANY_INFO.address} ${COMPANY_INFO.district}`)}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
} as const;

export type ContactTopicItem = {
  id: string;
  title: string;
  description: string;
  link?: { label: string; href: string; external?: boolean };
};

export const CONTACT_TOPICS: readonly ContactTopicItem[] = [
  {
    id: 'product-advice',
    title: 'สอบถามสินค้าและปรึกษาขนาดยา',
    description:
      'แนะนำให้เจ้าของสัตว์เลี้ยงแจ้งชนิดสัตว์ อายุ น้ำหนักตัวล่าสุด โรคประจำตัว และชื่อยาหรืออาหารที่ใช้อยู่ผ่าน LINE OA @sopet',
    link: {
      label: 'ทัก LINE OA @sopet',
      href: COMPANY_SOCIAL_URLS.line,
      external: true,
    },
  },
  {
    id: 'tracking',
    title: 'ติดตามสถานะพัสดุและเปลี่ยนบริษัทขนส่ง',
    description:
      'ส่งเลขออเดอร์พร้อมชื่อผู้รับมาทางปุ่มแชทหรือ LINE OA @sopet เพื่อให้ทีมงานส่งเลข Tracking Number หรือปรับขนส่งให้ก่อนตัดรอบ (ช่วงเที่ยงถึงบ่ายโมง)',
    link: {
      label: 'ติดตามสถานะคำสั่งซื้อ',
      href: '/track',
    },
  },
  {
    id: 'returns',
    title: 'แจ้งคืนสินค้าและขอคืนเงิน',
    description:
      'แจ้งเรื่องภายใน 2 วัน นับจากวันที่ได้รับสินค้าผ่านระบบของแพลตฟอร์ม Sopet พร้อมแนบภาพถ่ายสินค้าในกรณีสินค้าชำรุดหรือหมดอายุ',
    link: {
      label: 'อ่านนโยบายการคืนเงิน',
      href: '/policy/refund-policy',
    },
  },
  {
    id: 'partner',
    title: 'สนใจเปิดร้านหรือร่วมเป็นพาร์ตเนอร์',
    description:
      'โรงพยาบาลสัตว์ คลินิก และร้านขายยาสัตว์ที่มีใบอนุญาตถูกต้องส่งรายละเอียดติดต่อมาที่อีเมล sopetofficial@gmail.com หรือ LINE OA @sopet ได้เลย',
    link: {
      label: `ส่งอีเมลถึง ${COMPANY_INFO.email}`,
      href: `mailto:${COMPANY_INFO.email}`,
      external: true,
    },
  },
];

export const CONTACT_TRUST_LINKS = [
  { label: 'นโยบายการคืนเงิน', href: '/policy/refund-policy' },
  { label: 'นโยบายความเป็นส่วนตัว', href: '/policy/privacy-policy' },
  { label: 'ศูนย์ความปลอดภัย', href: '/security' },
] as const;
