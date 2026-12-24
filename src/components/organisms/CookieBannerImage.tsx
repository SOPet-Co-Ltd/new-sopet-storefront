'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const COOKIE_WEBP = '/images/cookie/cookie-banner.webp';
const COOKIE_PNG = '/images/cookie/cookie-banner.png';

type CookieBannerImageProps = {
  width: number;
  height: number;
  className?: string;
  alt?: string;
};

/** Local static asset; fall back from webp to png when webp fails to decode. */
export function CookieBannerImage({ width, height, className, alt = '' }: CookieBannerImageProps) {
  const [src, setSrc] = useState(COOKIE_WEBP);

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      aria-hidden={alt === '' ? true : undefined}
      className={cn('shrink-0 object-contain', className)}
      onError={() => {
        setSrc((current) => (current === COOKIE_WEBP ? COOKIE_PNG : current));
      }}
    />
  );
}
