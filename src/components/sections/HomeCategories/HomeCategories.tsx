'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CategoryCard } from '@/components/molecules/CategoryCard';
import { useCategories, type Category } from '@/lib/hooks/useCategories';

const BASE_MOBILE_SCROLLER_CLASS =
  'max-md:-mx-4 max-md:flex max-md:gap-sop-8px max-md:overflow-x-auto max-md:overscroll-x-contain max-md:touch-pan-x max-md:snap-x max-md:snap-mandatory max-md:pl-4 max-md:pr-4 max-md:scroll-pl-4 max-md:scroll-pr-4 max-md:[-ms-overflow-style:none] max-md:scrollbar-none max-md:[&::-webkit-scrollbar]:hidden';

const BASE_MOBILE_COLUMN_CLASS =
  'flex shrink-0 flex-col gap-sop-8px max-md:w-[calc((100vw-3rem)/2)] max-md:snap-start max-md:snap-always';

/** Desktop layout depends on count: <=5 is 1 row, 6-10 is 2 rows (5 cols), >10 is 2 rows scrolling horizontally with a peek of the next column. */
function getLayoutClasses(count: number): { listClass: string; columnClass: string } {
  if (count <= 5) {
    return {
      listClass: `${BASE_MOBILE_SCROLLER_CLASS} md:grid md:grid-flow-col md:auto-cols-fr md:gap-sop-20px md:overflow-visible`,
      columnClass: `${BASE_MOBILE_COLUMN_CLASS} md:contents`,
    };
  }

  if (count <= 10) {
    return {
      listClass: `${BASE_MOBILE_SCROLLER_CLASS} md:grid md:grid-cols-5 md:gap-sop-20px md:overflow-visible`,
      columnClass: `${BASE_MOBILE_COLUMN_CLASS} md:contents`,
    };
  }

  return {
    listClass: `${BASE_MOBILE_SCROLLER_CLASS} md:flex md:gap-sop-20px md:overflow-x-auto md:overscroll-x-contain md:touch-pan-x md:snap-x md:snap-mandatory md:[-ms-overflow-style:none] md:scrollbar-none md:[&::-webkit-scrollbar]:hidden`,
    columnClass: `${BASE_MOBILE_COLUMN_CLASS} md:min-w-[180px] md:w-[calc((100%_-_5_*_var(--spacing-sop-20px)_-_28px)/5)] md:gap-sop-20px md:snap-start md:snap-always`,
  };
}

function getEdgeFadeMask(canScrollLeft: boolean, canScrollRight: boolean): string | undefined {
  if (canScrollLeft && canScrollRight) {
    return 'linear-gradient(to right, transparent 0, black 32px, black calc(100% - 48px), transparent 100%)';
  }
  if (canScrollRight) {
    return 'linear-gradient(to right, black calc(100% - 48px), transparent 100%)';
  }
  if (canScrollLeft) {
    return 'linear-gradient(to right, transparent 0, black 32px)';
  }
  return undefined;
}

const ROWS_PER_COLUMN = 2;

function chunkIntoColumns<T>(items: T[], rowsPerColumn: number): T[][] {
  const columns: T[][] = [];
  for (let index = 0; index < items.length; index += rowsPerColumn) {
    columns.push(items.slice(index, index + rowsPerColumn));
  }
  return columns;
}

function CategorySkeletonGrid() {
  const count = 5;
  const { listClass, columnClass } = getLayoutClasses(count);
  const columns = chunkIntoColumns(
    Array.from({ length: count }, (_, index) => index),
    ROWS_PER_COLUMN,
  );

  return (
    <div className={listClass} aria-hidden="true">
      {columns.map((column) => (
        <div key={column[0]} className={columnClass}>
          {column.map((index) => (
            <div
              key={index}
              className="h-16 w-full rounded-sop-20 bg-sop-neutral-gray-600 animate-pulse"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

type HomeCategoriesProps = {
  heading?: string;
  initialCategories?: Category[];
};

export function HomeCategories({
  heading = 'เลือกซื้อตามหมวดหมู่',
  initialCategories,
}: HomeCategoriesProps) {
  const { categories: fetchedCategories, loading, error, refetch } = useCategories();
  const categories = initialCategories ?? fetchedCategories;
  const showLoading = !initialCategories && loading;
  const isScrollable = categories.length > 10;

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || !isScrollable) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, [isScrollable]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !isScrollable) return;

    updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollState) : null;
    resizeObserver?.observe(el);

    return () => {
      el.removeEventListener('scroll', updateScrollState);
      resizeObserver?.disconnect();
    };
  }, [isScrollable, updateScrollState, categories.length]);

  const handleScrollBy = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientWidth * 0.6));
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  if (showLoading) {
    return (
      <section className="w-full" aria-busy="true">
        <h2 className="mb-5 sop-body-lg-medium text-sop-neutral-gray-200">{heading}</h2>
        <CategorySkeletonGrid />
      </section>
    );
  }

  if (error) {
    return (
      <section className="w-full">
        <h2 className="mb-5 sop-body-lg-medium text-sop-neutral-gray-200">{heading}</h2>
        <button
          type="button"
          onClick={() => void refetch()}
          className="sop-body-sm-medium text-sop-primary-500 underline"
        >
          โหลดหมวดหมู่ไม่สำเร็จ — ลองอีกครั้ง
        </button>
      </section>
    );
  }

  if (categories.length === 0) {
    return (
      <section className="w-full">
        <h2 className="mb-5 sop-body-lg-medium text-sop-neutral-gray-200">{heading}</h2>
        <p className="sop-body-sm-regular text-sop-neutral-gray-300">ไม่พบหมวดหมู่</p>
      </section>
    );
  }

  const { listClass, columnClass } = getLayoutClasses(categories.length);
  const columns = chunkIntoColumns(categories, ROWS_PER_COLUMN);
  const fadeMask = isScrollable ? getEdgeFadeMask(canScrollLeft, canScrollRight) : undefined;

  return (
    <section className="w-full">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="sop-body-lg-medium text-sop-neutral-gray-200">{heading}</h2>
        {isScrollable && (canScrollLeft || canScrollRight) && (
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              aria-label="เลื่อนหมวดหมู่ไปทางซ้าย"
              onClick={() => handleScrollBy('left')}
              disabled={!canScrollLeft}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-sop-additionalblue-200 bg-white text-sop-neutral-gray-200 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sop-primary-500 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M10 3.5L5.5 8L10 12.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              aria-label="เลื่อนหมวดหมู่ไปทางขวา"
              onClick={() => handleScrollBy('right')}
              disabled={!canScrollRight}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-sop-additionalblue-200 bg-white text-sop-neutral-gray-200 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sop-primary-500 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        )}
      </div>
      <div
        ref={scrollerRef}
        className={listClass}
        style={fadeMask ? { maskImage: fadeMask, WebkitMaskImage: fadeMask } : undefined}
      >
        {columns.map((column) => (
          <div key={column[0].id} className={columnClass}>
            {column.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
