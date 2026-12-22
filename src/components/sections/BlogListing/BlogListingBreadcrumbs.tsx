import Link from 'next/link';

/** Server-rendered breadcrumbs for the blog index (avoids client `Breadcrumbs`). */
export function BlogListingBreadcrumbs() {
  return (
    <nav className="mb-4 hidden min-w-0 max-w-full md:flex" aria-label="breadcrumb">
      <ol className="flex min-w-0 max-w-full flex-nowrap items-center gap-2">
        <li className="inline-flex shrink-0 items-center">
          <Link
            href="/"
            className="inline-flex items-center whitespace-nowrap sop-breadcrumb text-sop-neutral-gray-400"
          >
            หน้าแรก
          </Link>
        </li>
        <li className="inline-flex min-w-0 flex-1 items-center overflow-hidden">
          <span className="px-2 text-sop-neutral-gray-400" aria-hidden="true">
            &gt;
          </span>
          <span
            className="ml-2 block min-w-0 truncate sop-breadcrumb text-sop-neutral-gray-200"
            aria-current="page"
          >
            บทความ
          </span>
        </li>
      </ol>
    </nav>
  );
}
