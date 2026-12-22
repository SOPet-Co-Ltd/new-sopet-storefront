export type BlogTocHeading = {
  level: 2 | 3;
  text: string;
  id: string;
};

function normalizeHeadingText(raw: string): string {
  return raw.replace(/\s+#+\s*$/, '').trim();
}

export function slugifyBlogHeading(text: string): string {
  const normalized = normalizeHeadingText(text);
  const asciiSlug = normalized
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (asciiSlug) return asciiSlug;

  const thaiSlug = normalized.replace(/[^\u0E00-\u0E7F]+/g, '-').replace(/^-+|-+$/g, '');
  return thaiSlug || 'section';
}

function stripMarkdownForReading(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>#-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estimateBlogReadingTimeMinutes(markdown: string): number {
  const text = stripMarkdownForReading(markdown);
  if (!text) return 1;

  const thaiCharCount = (text.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const latinWordCount = text
    .replace(/[\u0E00-\u0E7F]/g, ' ')
    .split(/\s+/)
    .filter((part) => part.length > 0).length;

  const minutes = Math.ceil(thaiCharCount / 600 + latinWordCount / 200);
  return Math.max(1, minutes);
}

export function formatBlogReadingTimeLabel(minutes: number): string {
  return `อ่านประมาณ ${minutes} นาที`;
}

export function extractBlogTocHeadings(markdown: string): BlogTocHeading[] {
  const lines = markdown.split('\n');
  const headings: BlogTocHeading[] = [];
  const idCounts = new Map<string, number>();

  for (const line of lines) {
    const trimmed = line.trim();
    const h3Match = /^###(?!#)\s+(.+)$/.exec(trimmed);
    const h2Match = /^##(?!#)\s+(.+)$/.exec(trimmed);
    const match = h3Match ?? h2Match;
    if (!match) continue;

    const level: 2 | 3 = h3Match ? 3 : 2;
    const text = normalizeHeadingText(match[1]);
    const baseId = slugifyBlogHeading(text);
    const seen = idCounts.get(baseId) ?? 0;
    const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;
    idCounts.set(baseId, seen + 1);

    headings.push({ level, text, id });
  }

  return headings;
}

export function createBlogHeadingIdIterator(markdown: string): () => string {
  const headings = extractBlogTocHeadings(markdown);
  let index = 0;
  return () => headings[index++]?.id ?? `section-${index}`;
}
