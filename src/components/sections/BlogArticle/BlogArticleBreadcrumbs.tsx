import Link from 'next/link';

type BlogArticleBreadcrumbsProps = {
  title: string;
};

export function BlogArticleBreadcrumbs({ title }: BlogArticleBreadcrumbsProps) {
  return (
    <nav className="mb-0 min-w-0 max-w-full" aria-label="breadcrumb">
      <ol className="flex min-w-0 max-w-full flex-nowrap items-center gap-2">
        <li className="inline-flex shrink-0 items-center">
          <Link
            href="/"
            className="inline-flex items-center whitespace-nowrap sop-breadcrumb text-sop-neutral-gray-400"
          >
            หน้าแรก
          </Link>
        </li>
        <li className="inline-flex shrink-0 items-center">
          <span className="px-2 text-sop-neutral-gray-400" aria-hidden="true">
            &gt;
          </span>
          <Link
            href="/blog"
            className="ml-2 inline-flex items-center whitespace-nowrap sop-breadcrumb text-sop-neutral-gray-400"
          >
            บทความ
          </Link>
        </li>
        <li className="inline-flex min-w-0 flex-1 items-center overflow-hidden">
          <span className="px-2 text-sop-neutral-gray-400" aria-hidden="true">
            &gt;
          </span>
          <span
            className="ml-2 block min-w-0 truncate sop-breadcrumb text-sop-neutral-gray-200"
            aria-current="page"
            title={title}
          >
            {title}
          </span>
        </li>
      </ol>
    </nav>
  );
}
