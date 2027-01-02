/**
 * Text of the /about page. Every line restates something already public: the home page, the
 * policies, `COMPANY_INFO`, or the two university articles linked in `ABOUT_STORY`. Add a new
 * claim only when there is a source for it.
 */
export const ABOUT_PAGE = {
  path: '/about',
  title: 'เกี่ยวกับเรา',
  description:
    'Sopet (เดิมอยู่ที่ vetso.co) คือแพลตฟอร์มยา อาหาร และสินค้าสัตว์เลี้ยงจากโรงพยาบาลสัตว์ เริ่มจากนิสิตจุฬาฯ ที่ทำบริการปรึกษาสัตวแพทย์ออนไลน์',
  eyebrow: 'เกี่ยวกับ Sopet',
  /** Kept in phrases so Thai line breaks fall between them on a phone. */
  headingPhrases: ['แพลตฟอร์มยาสัตว์', 'ที่เริ่มจากบริการ', 'ปรึกษาสัตวแพทย์ออนไลน์'],
  lead: 'สั่งยา อาหาร และสินค้าสัตว์เลี้ยงจากโรงพยาบาลสัตว์ได้ในเว็บเดียว ส่งถึงบ้าน',
} as const;

export const COMPANY_FOUNDER = {
  name: 'ชวิน วิริยะโสภณ',
  alternateName: 'Chawin Viriyasopon',
  role: 'ผู้ร่วมก่อตั้งและ CEO',
  jobTitle: 'Co-Founder & CEO',
} as const;

export type AboutStoryItem = {
  id: string;
  period: string;
  text: string;
  source?: { label: string; href: string };
};

export const ABOUT_STORY: readonly AboutStoryItem[] = [
  {
    id: 'start',
    period: 'จุดเริ่มต้น',
    text: 'เพื่อนในทีมคนหนึ่งพาสัตว์เลี้ยงไปหาสัตวแพทย์ไม่ได้ เพราะน้ำท่วมบ้าน กลุ่มนิสิตหลักสูตร BAScii ของสถาบันนวัตกรรมบูรณาการแห่งจุฬาฯ (CSII) จึงทำ SOPet เป็นบริการปรึกษาสัตวแพทย์ออนไลน์',
    source: {
      label: 'อ่านเรื่องนี้ที่เว็บไซต์จุฬาฯ',
      href: 'https://www.chula.ac.th/highlight/47141/',
    },
  },
  {
    id: '2021',
    period: 'พ.ศ. 2564',
    text: 'มีสัตวแพทย์ในเครือข่ายกว่า 20 คน ให้คำปรึกษาผ่านแชท โทรศัพท์ และวิดีโอคอล',
  },
  {
    id: '2025',
    period: 'พ.ศ. 2568',
    text: 'ทีม Sopet ไปออกบูธที่งาน Try Everything 2025 กรุงโซล ในโครงการของ CSII และ Seoul Business Agency',
    source: {
      label: 'อ่านบันทึกการเดินทาง (ภาษาอังกฤษ)',
      href: 'https://csii.chula.ac.th/sopet-journal-exploring-koreas-startup-ecosystem-at-try-everything-2025/',
    },
  },
  {
    id: '2026',
    period: 'ธันวาคม 2569',
    text: 'ย้ายร้านจาก vetso.co มาที่ sopet.org เป็นร้านเดียวกัน ลิงก์เก่ายังเปิดได้ และพามาที่เว็บนี้',
  },
];

export type AboutPromise = {
  id: string;
  title: string;
  text: string;
  link?: { label: string; href: string };
};

export const ABOUT_PROMISES: readonly AboutPromise[] = [
  {
    id: 'source',
    title: 'ที่มาของสินค้า',
    text: 'ยาและสินค้ามาจากโรงพยาบาลสัตว์ที่จดทะเบียนถูกต้อง',
  },
  {
    id: 'vet',
    title: 'ปรึกษาสัตวแพทย์',
    text: 'ลูกค้า Sopet ปรึกษาสัตวแพทย์ผ่าน LINE ได้ตลอด 24 ชั่วโมง',
  },
  {
    id: 'delivery',
    title: 'จัดส่ง',
    text: 'ส่งด้วย EMS ไปรษณีย์ไทย หรือ Flash ปกติถึงใน 1-2 วันหลังส่งของให้ขนส่ง',
  },
  {
    id: 'refund',
    title: 'คืนเงิน',
    text: 'สินค้าชำรุดก่อนถึงมือหรือหมดอายุ คืนเงินเต็มจำนวน แจ้งภายใน 2 วันหลังได้รับของ ส่วนค่าส่งคืนลูกค้าเป็นผู้จ่าย',
    link: { label: 'อ่านนโยบายการคืนเงิน', href: '/policy/refund-policy' },
  },
];
