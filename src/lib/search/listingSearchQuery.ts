export function readListingSearchQueryFromParams(
  searchParams?: Record<string, string | string[] | undefined>,
): string | null {
  const raw = searchParams?.q;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed || null;
  }
  if (Array.isArray(raw)) {
    const trimmed = raw[0]?.trim();
    return trimmed || null;
  }
  return null;
}

export function appendListingSearchQueryToProductHref(
  href: string,
  searchQuery?: string | null,
): string {
  const trimmed = searchQuery?.trim();
  if (!trimmed) {
    return href;
  }

  const separator = href.includes('?') ? '&' : '?';
  return `${href}${separator}q=${encodeURIComponent(trimmed)}`;
}
