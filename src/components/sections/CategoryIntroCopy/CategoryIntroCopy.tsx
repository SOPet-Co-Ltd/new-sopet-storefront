import type { CategoryCopy } from '@/lib/seo/category-copy';

type CategoryIntroCopyProps = {
  copy: CategoryCopy;
};

/** Plain text about a main category, shown under the product grid (server-rendered). */
export function CategoryIntroCopy({ copy }: CategoryIntroCopyProps) {
  return (
    <section aria-labelledby="category-intro-heading" className="mx-auto mt-10 w-full max-w-4xl">
      <h2
        id="category-intro-heading"
        className="sop-headline-sm-medium text-sop-neutral-gray-200 md:sop-headline-md-medium"
      >
        {copy.heading}
      </h2>
      <div className="mt-4 flex flex-col gap-3">
        {copy.paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className="sop-body-sm-regular md:sop-body-md-regular leading-relaxed text-sop-neutral-gray-300"
          >
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
