export type CategoryCopy = {
  /** Section heading shown under the product grid. */
  heading: string;
  /** Plain-text paragraphs (no Markdown/HTML). */
  paragraphs: readonly string[];
  /** Optional meta description; falls back to the generic category template when omitted. */
  metaDescription?: string;
};

/**
 * Intro copy for main category pages, keyed by category slug (as in `/categories/{slug}`).
 * Rendered server-side on the indexable page only (page 1, no filters), so the text stays
 * attached to the canonical URL. Empty until the shop approves the copy.
 */
export const CATEGORY_COPY_BY_SLUG: Readonly<Record<string, CategoryCopy>> = {};

export function getCategoryCopy(slug: string): CategoryCopy | undefined {
  return CATEGORY_COPY_BY_SLUG[slug];
}
