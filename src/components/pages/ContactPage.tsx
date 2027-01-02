import type { ReactNode } from 'react';
import Link from 'next/link';

import {
  COMPANY_ALTERNATE_NAMES,
  COMPANY_INFO,
  COMPANY_PHONE_E164,
  COMPANY_SOCIAL_URLS,
} from '@/lib/constants/companyInfo';
import { CONTACT_PAGE, CONTACT_TOPICS, CONTACT_TRUST_LINKS } from '@/lib/constants/contactPage';

const CONTAINER = 'mx-auto w-full max-w-[1064px] px-4 md:px-8 xl:px-0';
const SECTION_HEADING =
  'sop-headline-md-bold text-sop-neutral-gray-100 md:sop-headline-lg-bold md:text-[28px] md:leading-[38px]';
const TEXT_LINK =
  'inline-block py-1 sop-body-md-medium text-sop-primary-600 underline underline-offset-4 hover:text-sop-primary-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-500';

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
      {children}
    </a>
  );
}

const CONTACT_CHANNELS: {
  id: string;
  channel: string;
  detail: ReactNode;
  bestFor: string;
  highlight?: boolean;
}[] = [
  {
    id: 'line',
    channel: 'LINE OA (แนะนำ — ตอบไวที่สุด)',
    detail: <ExternalLink href={COMPANY_SOCIAL_URLS.line}>{CONTACT_PAGE.lineHandle}</ExternalLink>,
    bestFor: 'สอบถามสินค้า เช็คสต็อก ปรึกษาขนาดยา แจ้งเปลี่ยนขนส่ง และขอเลขพัสดุ',
    highlight: true,
  },
  {
    id: 'chat',
    channel: 'แชทสดบนเว็บไซต์',
    detail: 'ปุ่มแชทมุมขวาล่างของทุกหน้าบน sopet.org',
    bestFor: 'คุยกับเจ้าหน้าที่ระหว่างเลือกดูสินค้าบนหน้าเว็บทันที',
  },
  {
    id: 'phone',
    channel: 'โทรศัพท์',
    detail: (
      <div className="flex flex-col gap-0.5">
        <a href={`tel:${COMPANY_PHONE_E164}`} className={TEXT_LINK}>
          {COMPANY_INFO.phone}
        </a>
        <span className="sop-body-sm-regular text-sop-neutral-gray-300">
          {CONTACT_PAGE.phoneHours}
        </span>
      </div>
    ),
    bestFor: 'กรณีเร่งด่วนหรือติดต่อสอบถามข้อมูลบริษัท',
  },
  {
    id: 'email',
    channel: 'อีเมล',
    detail: (
      <a href={`mailto:${COMPANY_INFO.email}`} className={TEXT_LINK}>
        {COMPANY_INFO.email}
      </a>
    ),
    bestFor: 'ส่งเอกสาร ประสานงานโรงพยาบาลสัตว์พาร์ตเนอร์ หรือเรื่องงานองค์กร',
  },
  {
    id: 'social',
    channel: 'โซเชียลมีเดียทางการ',
    detail: (
      <span className="flex flex-wrap gap-x-5 gap-y-1">
        <ExternalLink href={COMPANY_SOCIAL_URLS.facebook}>Facebook</ExternalLink>
        <ExternalLink href={COMPANY_SOCIAL_URLS.tiktok}>TikTok</ExternalLink>
      </span>
    ),
    bestFor: 'ติดตามข่าวสาร โปรโมชั่น และความรู้ดูแลสัตว์เลี้ยง',
  },
];

const COMPANY_ROWS: { label: string; value: ReactNode }[] = [
  { label: 'บริษัท', value: `${COMPANY_INFO.name} (แพลตฟอร์ม Sopet เดิมคือ Vetso)` },
  { label: 'ชื่ออื่นของร้าน', value: COMPANY_ALTERNATE_NAMES.join(', ') },
  {
    label: 'ที่อยู่จดทะเบียน',
    value: (
      <>
        {COMPANY_INFO.address} <span className="inline-block">{COMPANY_INFO.district}</span>
      </>
    ),
  },
  {
    label: 'สนับสนุนโดย',
    value: 'สถาบันนวัตกรรมบูรณาการแห่งจุฬาลงกรณ์มหาวิทยาลัย (CSII)',
  },
  {
    label: 'โทร',
    value: (
      <a href={`tel:${COMPANY_PHONE_E164}`} className={TEXT_LINK}>
        {COMPANY_INFO.phone}
      </a>
    ),
  },
  {
    label: 'อีเมล',
    value: (
      <a href={`mailto:${COMPANY_INFO.email}`} className={TEXT_LINK}>
        {COMPANY_INFO.email}
      </a>
    ),
  },
];

/** Contact channels, quick help topics, and registered company details (server-rendered). */
export function ContactPage() {
  return (
    <main className="w-full">
      <section aria-labelledby="contact-heading" className="bg-sop-primary-100">
        <div className={`${CONTAINER} flex flex-col gap-6 py-10 md:gap-8 md:py-16`}>
          <div className="flex max-w-[740px] flex-col gap-4">
            <p className="flex items-center gap-2 sop-body-md-bold text-sop-neutral-gray-100">
              <span className="size-2 rounded-full bg-sop-secondary-500" aria-hidden="true" />
              {CONTACT_PAGE.eyebrow}
            </p>
            <h1
              id="contact-heading"
              className="sop-headline-lg-bold text-balance text-sop-neutral-gray-100 lg:text-[32px] lg:leading-[44px]"
            >
              {CONTACT_PAGE.heading}
            </h1>
            <p className="sop-body-md-regular leading-[1.65] text-pretty text-sop-neutral-gray-200 md:sop-body-lg-regular md:leading-[1.65]">
              {CONTACT_PAGE.lead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href={CONTACT_PAGE.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-sop-32 bg-sop-primary-500 px-6 py-2.5 sop-body-md-medium text-sop-base-white transition-colors hover:bg-sop-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600"
            >
              แอด LINE OA {CONTACT_PAGE.lineHandle}
            </a>
            <a
              href={`tel:${COMPANY_PHONE_E164}`}
              className="inline-flex min-h-11 items-center justify-center rounded-sop-32 border border-sop-neutral-grayalpha-300 bg-sop-base-white px-6 py-2.5 sop-body-md-medium text-sop-neutral-gray-100 transition-colors hover:bg-sop-neutral-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600"
            >
              โทร {COMPANY_INFO.phone}
            </a>
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-channels-heading" className="bg-sop-base-white">
        <div className={`${CONTAINER} flex flex-col gap-8 py-12 md:py-20`}>
          <h2 id="contact-channels-heading" className={SECTION_HEADING}>
            ช่องทางติดต่อหลักของ Sopet
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-left">
              <thead>
                <tr className="border-b border-sop-neutral-grayalpha-300">
                  <th
                    scope="col"
                    className="py-3 pr-4 sop-body-sm-bold text-sop-neutral-gray-300 md:w-[280px]"
                  >
                    ช่องทาง
                  </th>
                  <th
                    scope="col"
                    className="py-3 pr-4 sop-body-sm-bold text-sop-neutral-gray-300 md:w-[280px]"
                  >
                    ข้อมูลติดต่อ
                  </th>
                  <th
                    scope="col"
                    className="hidden py-3 sop-body-sm-bold text-sop-neutral-gray-300 md:table-cell"
                  >
                    เหมาะสำหรับเรื่องไหน
                  </th>
                </tr>
              </thead>
              <tbody>
                {CONTACT_CHANNELS.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-sop-neutral-grayalpha-200 align-top last:border-b-0"
                  >
                    <th
                      scope="row"
                      className="py-4 pr-4 sop-body-md-bold text-sop-neutral-gray-100"
                    >
                      {item.channel}
                      <span className="mt-1 block sop-body-sm-regular leading-[1.6] text-sop-neutral-gray-300 md:hidden">
                        {item.bestFor}
                      </span>
                    </th>
                    <td className="py-4 pr-4 sop-body-md-regular leading-[1.6] text-sop-neutral-gray-100">
                      {item.detail}
                    </td>
                    <td className="hidden py-4 sop-body-md-regular leading-[1.6] text-sop-neutral-gray-200 md:table-cell">
                      {item.bestFor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-topics-heading" className="bg-sop-primary-100">
        <div className={`${CONTAINER} flex flex-col gap-8 py-12 md:py-20`}>
          <h2 id="contact-topics-heading" className={SECTION_HEADING}>
            เลือกหัวข้อติดต่อเพื่อให้ทีมงานช่วยดูแลได้เร็วขึ้น
          </h2>

          <div className="grid gap-4 md:grid-cols-2 md:gap-5">
            {CONTACT_TOPICS.map((topic) => (
              <article
                key={topic.id}
                className="flex flex-col gap-2 rounded-sop-28 bg-sop-base-white p-6"
              >
                <h3 className="sop-headline-sm-bold text-sop-neutral-gray-100">{topic.title}</h3>
                <p className="sop-body-lg-regular leading-[1.65] text-pretty text-sop-neutral-gray-200">
                  {topic.description}
                </p>
                {topic.link ? (
                  <p className="mt-auto pt-1">
                    {topic.link.external ? (
                      <ExternalLink href={topic.link.href}>{topic.link.label}</ExternalLink>
                    ) : (
                      <Link href={topic.link.href} className={TEXT_LINK}>
                        {topic.link.label}
                      </Link>
                    )}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-company-heading" className="bg-sop-base-white">
        <div
          className={`${CONTAINER} grid gap-8 py-12 md:py-20 lg:grid-cols-[320px_1fr] lg:gap-16`}
        >
          <div className="flex flex-col gap-4">
            <h2 id="contact-company-heading" className={SECTION_HEADING}>
              ข้อมูลบริษัทและที่อยู่จดทะเบียน
            </h2>
            <p className="sop-body-md-regular leading-[1.6] text-sop-neutral-gray-300">
              เอกสารนโยบายและข้อมูลความปลอดภัยของแพลตฟอร์ม
            </p>
            <ul className="flex flex-col gap-1">
              {CONTACT_TRUST_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={TEXT_LINK}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-8">
            <dl className="flex flex-col">
              {COMPANY_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="grid gap-1 border-b border-sop-neutral-grayalpha-200 py-4 first:pt-0 last:border-b-0 md:grid-cols-[180px_1fr] md:items-baseline md:gap-6"
                >
                  <dt className="sop-body-md-regular text-sop-neutral-gray-300">{row.label}</dt>
                  <dd className="sop-body-lg-regular leading-[1.6] break-words text-sop-neutral-gray-100">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2">
              <div className="overflow-hidden rounded-sop-28 border border-sop-neutral-grayalpha-200 bg-sop-neutral-gray-600">
                <iframe
                  title={`แผนที่ที่ตั้ง ${COMPANY_INFO.name}`}
                  src={CONTACT_PAGE.googleMapsEmbedUrl}
                  className="h-[300px] w-full border-0 md:h-[360px]"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <p>
                <ExternalLink href={CONTACT_PAGE.googleMapsUrl}>
                  เปิดแผนที่ใน Google Maps
                </ExternalLink>
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
