import type { BlogTocHeading } from '@/lib/blog/markdownUtils';
import { cn } from '@/lib/utils';

type BlogTableOfContentsProps = {
  headings: BlogTocHeading[];
  className?: string;
};

export function BlogTableOfContents({ headings, className }: BlogTableOfContentsProps) {
  if (headings.length < 2) return null;

  return (
    <nav
      aria-label="สารบัญบทความ"
      className={cn(
        'mb-8 rounded-sop-20 border border-sop-neutral-grayalpha-100 bg-sop-primary-100/50 p-4 md:mb-10 md:p-5',
        className,
      )}
    >
      <p className="mb-3 sop-body-sm-medium text-sop-neutral-gray-200">สารบัญ</p>
      <ol className="flex flex-col gap-2">
        {headings.map((heading) => (
          <li key={`${heading.id}-${heading.text}`} className={cn(heading.level === 3 && 'pl-4')}>
            <a
              href={`#${heading.id}`}
              className="sop-body-sm-regular text-sop-primary-600 underline-offset-2 hover:text-sop-primary-700 hover:underline"
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
