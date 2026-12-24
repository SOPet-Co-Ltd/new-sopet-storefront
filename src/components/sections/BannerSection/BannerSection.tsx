'use client';

import { useQuery } from '@apollo/client/react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import {
  PlatformBannersDocument,
  type PlatformBannersQuery,
} from '@/lib/graphql/generated/graphql';
import { useBannerCarousel } from './useBannerCarousel';

const isExternalHref = (href: string): boolean => /^https?:\/\//i.test(href);

type BannerSlideImagesProps = {
  imageUrl: string;
  mobileImageUrl?: string;
  alt: string;
  priority: boolean;
  fetchPriority: 'high' | 'auto';
  imageClassName: string;
};

function BannerSlideImages({
  imageUrl,
  mobileImageUrl,
  alt,
  priority,
  fetchPriority,
  imageClassName,
}: BannerSlideImagesProps) {
  const [desktopFailed, setDesktopFailed] = useState(false);
  const [mobileFailed, setMobileFailed] = useState(false);
  const hasMobileImage = Boolean(mobileImageUrl);
  const allFailed = desktopFailed && (!hasMobileImage || mobileFailed);

  if (allFailed) {
    return (
      <div
        className={`${imageClassName} min-h-full bg-sop-additionalblue-300`}
        aria-hidden="true"
      />
    );
  }

  return (
    <>
      {!desktopFailed ? (
        <Image
          priority={priority}
          fetchPriority={fetchPriority}
          src={imageUrl}
          alt={alt}
          width={1440}
          height={480}
          sizes="100vw"
          className={`${imageClassName} ${hasMobileImage ? 'hidden md:block' : ''}`}
          onError={() => setDesktopFailed(true)}
        />
      ) : null}
      {hasMobileImage && !mobileFailed ? (
        <Image
          priority={priority}
          fetchPriority={fetchPriority}
          src={mobileImageUrl as string}
          alt={alt}
          width={768}
          height={576}
          sizes="100vw"
          className={`${imageClassName} md:hidden`}
          onError={() => setMobileFailed(true)}
        />
      ) : null}
    </>
  );
}

function BannerSkeleton() {
  return (
    <div
      className="w-full aspect-4/3 bg-sop-neutral-gray-600 animate-pulse md:aspect-auto md:h-[480px]"
      aria-hidden="true"
    />
  );
}

type BannerSectionProps = {
  initialBanners?: PlatformBannersQuery['platformBanners'];
};

export function BannerSection({ initialBanners }: BannerSectionProps = {}) {
  // Skip client-side query when SSR already provided banner data.
  // Without this, the browser had to wait for a full Apollo round-trip (~2700ms)
  // before it could discover the LCP banner image URL, causing extremely slow LCP.
  const { data, loading, error, refetch } = useQuery(PlatformBannersDocument, {
    skip: Boolean(initialBanners),
  });

  const bannerSource = initialBanners ?? data?.platformBanners ?? [];
  const banners = bannerSource
    .filter((banner) => banner.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((banner) => ({
      id: banner.id,
      image_url: banner.imageUrl,
      mobile_image_url: banner.mobileImageUrl ?? undefined,
      name: banner.title,
      href: banner.linkUrl ?? undefined,
      order: banner.sortOrder,
    }));

  const {
    loopedBanners,
    currentIndex,
    displayIndex,
    hasLoop,
    isDragging,
    dragOffsetPx,
    isTransitionEnabled,
    goToIndex,
    startDrag,
    moveDrag,
    endDrag,
    handleTransitionEnd,
    preventDragStart,
    preventClickAfterDrag,
  } = useBannerCarousel({ banners });

  const showLoading = !initialBanners && loading;

  if (showLoading) {
    return (
      <section className="w-full flex flex-col gap-sop-12px" aria-busy="true">
        <BannerSkeleton />
      </section>
    );
  }

  if (error && !initialBanners) {
    return (
      <section className="w-full px-4 py-2">
        <button
          type="button"
          onClick={() => void refetch()}
          className="sop-body-sm-medium text-sop-primary-500 underline"
        >
          โหลดแบนเนอร์ไม่สำเร็จ — ลองอีกครั้ง
        </button>
      </section>
    );
  }

  const totalBanners = banners.length;

  if (!totalBanners) {
    return null;
  }

  return (
    <section className="w-full flex flex-col gap-sop-12px">
      <div
        className={`relative w-full overflow-hidden bg-sop-neutral-gray-600 select-none touch-pan-y ${
          hasLoop ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        onMouseDown={(event) => startDrag(event.clientX)}
        onMouseMove={(event) => moveDrag(event.clientX)}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        onTouchStart={(event) => startDrag(event.touches[0]?.clientX ?? 0)}
        onTouchMove={(event) => moveDrag(event.touches[0]?.clientX ?? 0)}
        onTouchEnd={endDrag}
        onTouchCancel={endDrag}
        onDragStart={preventDragStart}
      >
        <div
          className={`flex aspect-4/3 transition-transform ease-in-out md:aspect-auto md:h-[480px] ${
            isDragging || !isTransitionEnabled ? 'duration-0' : 'duration-500'
          }`}
          style={{
            transform: `translateX(calc(-${displayIndex * 100}% + ${dragOffsetPx}px))`,
          }}
          onTransitionEnd={handleTransitionEnd}
        >
          {loopedBanners.map((banner, index) => {
            const key = `${banner.id}-${index}`;
            const isFirstVisibleBanner = index === (hasLoop ? 1 : 0);
            const slideClassName =
              'relative h-full w-full shrink-0 grow-0 basis-full overflow-hidden';
            const imageClassName = 'h-full w-full object-cover object-center';
            const image = (
              <BannerSlideImages
                imageUrl={banner.image_url}
                mobileImageUrl={banner.mobile_image_url}
                alt={banner.name || 'แบนเนอร์'}
                priority={isFirstVisibleBanner}
                fetchPriority={isFirstVisibleBanner ? 'high' : 'auto'}
                imageClassName={imageClassName}
              />
            );

            if (!banner.href) {
              return (
                <div key={key} className={slideClassName} onClickCapture={preventClickAfterDrag}>
                  {image}
                </div>
              );
            }

            if (isExternalHref(banner.href)) {
              return (
                <a
                  key={key}
                  href={banner.href}
                  target="_blank"
                  rel="noreferrer"
                  className={slideClassName}
                  onClickCapture={preventClickAfterDrag}
                >
                  {image}
                </a>
              );
            }

            return (
              <Link
                href={banner.href}
                key={key}
                className={slideClassName}
                onClickCapture={preventClickAfterDrag}
              >
                {image}
              </Link>
            );
          })}
        </div>

        {hasLoop && (
          <div className="absolute right-sop-32px bottom-sop-16px rounded-sop-100px bg-sop-neutral-grayalpha-900 px-sop-12px py-sop-4px">
            <div className="flex items-center justify-center gap-sop-4px">
              {banners.map((banner, index) => {
                const isActive = index + 1 === currentIndex;

                return (
                  <button
                    type="button"
                    key={banner.id}
                    onClick={() => goToIndex(index)}
                    className="flex min-h-[24px] min-w-[24px] items-center justify-center p-1"
                    aria-label={`ไปแบนเนอร์ ${index + 1}`}
                    aria-current={isActive ? 'true' : 'false'}
                  >
                    <span
                      className={`h-sop-8px rounded-sop-100px transition-all block ${
                        isActive
                          ? 'w-sop-24px bg-sop-primary-500'
                          : 'w-sop-8px bg-sop-neutral-gray-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
