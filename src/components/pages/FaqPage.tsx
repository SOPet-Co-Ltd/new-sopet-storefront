import Link from 'next/link';

import { FAQ_CATEGORIES, FAQ_CTA, FAQ_PAGE, type FaqLink } from '@/lib/constants/faqPage';

const CONTAINER = 'mx-auto w-full max-w-[1064px] px-4 md:px-8 xl:px-0';
const SECTION_HEADING =
  'sop-headline-md-bold text-sop-neutral-gray-100 md:sop-headline-lg-bold md:text-[28px] md:leading-[38px]';
const TEXT_LINK =
  'inline-flex min-h-[44px] items-center sop-body-md-medium text-sop-primary-600 underline underline-offset-4 transition-colors hover:text-sop-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600';

function FaqItemLink({ link }: { link: FaqLink }) {
  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
        {link.label}
      </a>
    );
  }

  return (
    <Link href={link.href} className={TEXT_LINK}>
      {link.label}
    </Link>
  );
}

/** Frequently asked questions about Sopet (server-rendered, matches FAQPage JSON-LD 1:1). */
export function FaqPage() {
  return (
    <main className="w-full">
      <section aria-labelledby="faq-heading" className="bg-sop-primary-100">
        <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:gap-8 md:py-16`}>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 sop-body-sm-regular text-sop-neutral-gray-300">
              <li>
                <Link
                  href="/"
                  className="underline-offset-4 hover:text-sop-neutral-gray-100 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600"
                >
                  หน้าแรก
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-sop-neutral-gray-100">
                {FAQ_PAGE.breadcrumbLabel}
              </li>
            </ol>
          </nav>

          <div className="flex max-w-[760px] flex-col gap-3 md:gap-4">
            <h1
              id="faq-heading"
              className="sop-headline-lg-bold tracking-normal text-sop-neutral-gray-100 lg:text-[32px] lg:leading-[46px]"
            >
              {FAQ_PAGE.heading}
            </h1>
            <p className="sop-body-md-regular text-pretty leading-[1.65] tracking-normal text-sop-neutral-gray-300 md:sop-body-lg-regular md:leading-[1.65]">
              {FAQ_PAGE.intro}
            </p>
          </div>

          <nav aria-label="หมวดคำถามที่พบบ่อย">
            <ul className="flex flex-wrap gap-2 md:gap-3">
              {FAQ_CATEGORIES.map((category) => (
                <li key={category.id}>
                  <a
                    href={`#${category.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-sop-36px border border-sop-neutral-grayalpha-200 bg-sop-base-white px-4 py-2 sop-body-sm-medium text-sop-neutral-gray-100 transition-colors hover:border-sop-primary-500 hover:text-sop-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600"
                  >
                    {category.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <div className="bg-sop-base-white">
        {FAQ_CATEGORIES.map((category, categoryIndex) => (
          <section
            key={category.id}
            id={category.id}
            aria-labelledby={`${category.id}-heading`}
            className="scroll-mt-24 border-b border-sop-neutral-grayalpha-200 last:border-b-0"
          >
            <div
              className={`${CONTAINER} grid gap-6 py-10 md:py-16 lg:grid-cols-[280px_1fr] lg:gap-14`}
            >
              <div className="flex flex-col gap-1 lg:sticky lg:top-24 lg:self-start">
                <p className="sop-body-sm-medium text-sop-primary-700">
                  หมวดที่ {categoryIndex + 1}
                </p>
                <h2 id={`${category.id}-heading`} className={SECTION_HEADING}>
                  {category.title}
                </h2>
              </div>

              <div className="flex flex-col">
                {category.items.map((item) => (
                  <article
                    key={item.id}
                    id={item.id}
                    className="flex flex-col gap-2 border-b border-sop-neutral-grayalpha-200 py-6 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <h3 className="sop-headline-sm-bold leading-[1.55] tracking-normal text-sop-neutral-gray-100">
                      {item.question}
                    </h3>
                    <p className="sop-body-md-regular text-pretty leading-[1.65] tracking-normal text-sop-neutral-gray-200 md:sop-body-lg-regular md:leading-[1.65]">
                      {item.answer}
                    </p>
                    {item.links?.length ? (
                      <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
                        {item.links.map((link) => (
                          <FaqItemLink key={link.href} link={link} />
                        ))}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <section aria-labelledby="faq-cta-heading" className="bg-sop-primary-100">
        <div className={`${CONTAINER} py-12 md:py-16`}>
          <div className="flex flex-col gap-5 rounded-sop-28 bg-sop-base-white p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:p-10">
            <div className="flex max-w-[600px] flex-col gap-2">
              <h2
                id="faq-cta-heading"
                className="sop-headline-sm-bold leading-[1.55] tracking-normal text-sop-neutral-gray-100 md:sop-headline-md-bold"
              >
                {FAQ_CTA.heading}
              </h2>
              <p className="sop-body-md-regular text-pretty leading-[1.65] tracking-normal text-sop-neutral-gray-300">
                {FAQ_CTA.description}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href={FAQ_CTA.primaryHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded-sop-36px bg-sop-primary-600 px-6 py-2.5 sop-body-md-medium text-sop-base-white transition-colors hover:bg-sop-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600"
              >
                {FAQ_CTA.primaryLabel}
              </a>
              <Link
                href={FAQ_CTA.secondaryHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-sop-36px border border-sop-neutral-grayalpha-200 bg-sop-base-white px-6 py-2.5 sop-body-md-medium text-sop-neutral-gray-100 transition-colors hover:border-sop-primary-500 hover:text-sop-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sop-primary-600"
              >
                {FAQ_CTA.secondaryLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
