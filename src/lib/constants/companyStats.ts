export type CompanyStat = {
  value: string;
  hasPlus?: boolean;
  label: string;
};

/** Figures shown on the home page and on /about. One source so the two can never disagree. */
export const COMPANY_STATS: readonly CompanyStat[] = [
  { value: '5K', hasPlus: true, label: 'เจ้าของผู้ไว้วางใจ' },
  { value: '20K', hasPlus: true, label: 'ออเดอร์ที่จัดส่งแล้ว' },
  { value: '20', hasPlus: true, label: 'โรงพยาบาลพาร์ทเนอร์' },
  { value: '4.9', hasPlus: false, label: 'คะแนนรีวิวเฉลี่ย' },
];
