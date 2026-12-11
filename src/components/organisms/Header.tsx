import { Navbar } from './Navbar';

/**
 * Promo bar is h-12 (3rem). Search row is py-2.5 (1.25rem) plus the h-12 field (3rem).
 */
const HEADER_SPACER_CLASS = 'h-[calc(7.25rem+env(safe-area-inset-top,0px))] shrink-0';

export function Header() {
  return (
    <>
      <header
        aria-label="Site header"
        className="fixed inset-x-0 top-0 z-40 w-full bg-sop-primary-100/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md"
      >
        <Navbar />
      </header>
      <div className={HEADER_SPACER_CLASS} aria-hidden="true" />
    </>
  );
}
