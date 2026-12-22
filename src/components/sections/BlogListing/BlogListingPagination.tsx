'use client';

import Link from 'next/link';
import { LeftPointSquareIcon } from '@/components/atoms/icons/filled/LeftPointSquareIcon';
import { RightPointSquareIcon } from '@/components/atoms/icons/filled/RightPointSquareIcon';

type BlogListingPaginationProps = {
  currentPage: number;
  totalPages: number;
};

function pageHref(page: number): string {
  if (page <= 1) return '/blog';
  return `/blog?page=${page}`;
}

export function BlogListingPagination({ currentPage, totalPages }: BlogListingPaginationProps) {
  if (totalPages <= 1) return null;

  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  return (
    <nav className="flex items-center justify-center gap-2 py-6" aria-label="การแบ่งหน้าบทความ">
      <Link
        href={pageHref(currentPage - 1)}
        aria-label="หน้าก่อนหน้า"
        className={isFirstPage ? 'pointer-events-none opacity-40' : undefined}
      >
        <LeftPointSquareIcon className="size-8" />
      </Link>
      <span className="text-sm text-sop-neutral-700">
        หน้า {currentPage}/{totalPages}
      </span>
      <Link
        href={pageHref(currentPage + 1)}
        aria-label="หน้าถัดไป"
        className={isLastPage ? 'pointer-events-none opacity-40' : undefined}
      >
        <RightPointSquareIcon className="size-8" />
      </Link>
    </nav>
  );
}
