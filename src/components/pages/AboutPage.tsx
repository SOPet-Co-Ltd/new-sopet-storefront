import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import {
  ABOUT_PAGE,
  ABOUT_PROMISES,
  ABOUT_STORY,
  COMPANY_FOUNDER,
} from '@/lib/constants/aboutPage';
import {
  COMPANY_ALTERNATE_NAMES,
  COMPANY_INFO,
  COMPANY_PHONE_E164,
  COMPANY_SOCIAL_URLS,
} from '@/lib/constants/companyInfo';
import { COMPANY_STATS } from '@/lib/constants/companyStats';

const CONTAINER = 'mx-auto w-full max-w-[1064px] px-4 md:px-8 xl:px-0';
const SECTION_HEADING =
  'sop-headline-md-bold text-sop-neutral-gray-100 md:sop-headline-lg-bold md:text-[28px] md:leading-[38px]';
const TEXT_LINK =
  'inline-block py-1 sop-body-md-medium text-sop-primary-600 underline underline-offset-4 hover:text-sop-primary-700';

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
      {children}
    </a>
  );
}

const COMPANY_ROWS: { label: string; value: ReactNode }[] = [
  { label: 'บริษัท', value: COMPANY_INFO.name },
  { label: 'ชื่ออื่นของร้าน', value: COMPANY_ALTERNATE_NAMES.join(', ') },
  { label: COMPANY_FOUNDER.role, value: COMPANY_FOUNDER.name },
  {
    label: 'สนับสนุนโดย',
    value: 'สถาบันนวัตกรรมบูรณาการแห่งจุฬาลงกรณ์มหาวิทยาลัย (CSII)',
  },
  {
    label: 'ที่อยู่',
    value: (
      <>
        {COMPANY_INFO.address} <span className="inline-block">{COMPANY_INFO.district}</span>
      </>
    ),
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
  {
    label: 'ช่องทางอื่น',
    value: (
      <span className="flex flex-wrap gap-x-5 gap-y-2">
        <ExternalLink href={COMPANY_SOCIAL_URLS.line}>LINE @sopet</ExternalLink>
        <ExternalLink href={COMPANY_SOCIAL_URLS.facebook}>Facebook</ExternalLink>
        <ExternalLink href={COMPANY_SOCIAL_URLS.tiktok}>TikTok</ExternalLink>
      </span>
    ),
  },
];

/** Who runs Sopet, where it came from and how to reach the company (server-rendered). */
export function AboutPage() {
  return (
    <main className="w-full">
      <section aria-labelledby="about-heading" className="bg-sop-primary-100">
        <div className={`${CONTAINER} flex flex-col gap-10 py-8 md:gap-14 md:py-16`}>
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between lg:gap-12">
            <div className="flex w-full flex-col gap-3 md:flex-1 md:gap-4 lg:max-w-[500px]">
              <p className="flex items-center gap-2 sop-body-md-bold text-sop-neutral-gray-100">
                <span className="size-2 rounded-full bg-sop-secondary-500" aria-hidden="true" />
                {ABOUT_PAGE.eyebrow}
              </p>
              <h1
                id="about-heading"
                className="sop-headline-lg-bold text-sop-neutral-gray-100 lg:text-[32px] lg:leading-[44px]"
              >
                {ABOUT_PAGE.headingPhrases.map((phrase, index) => (
                  <span key={phrase} className="inline-block">
                    {phrase}
                    {index === 0 ? <>&nbsp;</> : null}
                  </span>
                ))}
              </h1>
              <p className="sop-body-md-regular text-pretty text-sop-neutral-gray-300 md:sop-body-lg-regular">
                {ABOUT_PAGE.lead}
              </p>
            </div>
            <Image
              src="/images/about/founders.webp"
              alt="ผู้ก่อตั้ง Sopet"
              width={522}
              height={412}
              priority
              sizes="(min-width: 1024px) 480px, (min-width: 768px) 340px, 100vw"
              className="h-auto w-full max-w-[522px] self-center md:w-[340px] md:shrink-0 lg:w-[480px]"
            />
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-7 text-center md:grid-cols-4">
            {COMPANY_STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-1">
                <dt className="sop-body-sm-regular text-sop-neutral-gray-300 md:sop-body-md-regular">
                  {stat.label}
                </dt>
                <dd className="text-3xl font-bold tracking-tight text-sop-neutral-gray-100 lg:text-[40px] lg:leading-[48px]">
                  {stat.value}
                  {stat.hasPlus ? <span className="text-sop-primary-500">+</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="about-story-heading" className="bg-sop-base-white">
        <div
          className={`${CONTAINER} grid gap-8 py-12 md:py-20 lg:grid-cols-[320px_1fr] lg:gap-16`}
        >
          <h2 id="about-story-heading" className={SECTION_HEADING}>
            ความเป็นมาของ Sopet
          </h2>
          <ol className="flex flex-col">
            {ABOUT_STORY.map((item) => (
              <li key={item.id} className="group relative flex flex-col gap-2 pb-10 pl-7 last:pb-0">
                <span
                  className="absolute left-[5px] top-3 h-full w-0.5 bg-sop-primary-300 group-last:hidden"
                  aria-hidden="true"
                />
                <span
                  className="absolute left-0 top-1.5 size-3 rounded-full bg-sop-primary-500"
                  aria-hidden="true"
                />
                <h3 className="sop-body-lg-bold text-sop-primary-700">{item.period}</h3>
                <p className="sop-body-lg-regular text-pretty text-sop-neutral-gray-200">
                  {item.text}
                </p>
                {item.source ? (
                  <p>
                    <ExternalLink href={item.source.href}>{item.source.label}</ExternalLink>
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="about-promise-heading" className="bg-sop-primary-100">
        <div className={`${CONTAINER} flex flex-col gap-8 py-12 md:py-20`}>
          <h2 id="about-promise-heading" className={SECTION_HEADING}>
            ซื้อกับ Sopet
          </h2>
          <div className="grid gap-4 md:grid-cols-2 md:gap-5">
            {ABOUT_PROMISES.map((promise) => (
              <article
                key={promise.id}
                className="flex flex-col gap-2 rounded-sop-28 bg-sop-base-white p-6"
              >
                <h3 className="sop-headline-sm-bold text-sop-neutral-gray-100">{promise.title}</h3>
                <p className="sop-body-lg-regular text-pretty text-sop-neutral-gray-200">
                  {promise.text}
                </p>
                {promise.link ? (
                  <p>
                    <Link href={promise.link.href} className={TEXT_LINK}>
                      {promise.link.label}
                    </Link>
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="about-company-heading" className="bg-sop-base-white">
        <div
          className={`${CONTAINER} grid gap-8 py-12 md:py-20 lg:grid-cols-[320px_1fr] lg:gap-16`}
        >
          <h2 id="about-company-heading" className={SECTION_HEADING}>
            ข้อมูลบริษัท
          </h2>
          <dl className="flex flex-col">
            {COMPANY_ROWS.map((row) => (
              <div
                key={row.label}
                className="grid gap-1 border-b border-sop-neutral-grayalpha-200 py-4 first:pt-0 last:border-b-0 md:grid-cols-[180px_1fr] md:items-baseline md:gap-6"
              >
                <dt className="sop-body-md-regular text-sop-neutral-gray-300">{row.label}</dt>
                <dd className="sop-body-lg-regular break-words text-sop-neutral-gray-100">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
