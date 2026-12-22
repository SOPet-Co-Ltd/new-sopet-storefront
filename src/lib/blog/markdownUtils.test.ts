import { describe, expect, it } from 'vitest';

import {
  estimateBlogReadingTimeMinutes,
  extractBlogTocHeadings,
  formatBlogReadingTimeLabel,
} from '@/lib/blog/markdownUtils';

describe('estimateBlogReadingTimeMinutes', () => {
  it('returns at least 1 minute for empty markdown', () => {
    expect(estimateBlogReadingTimeMinutes('')).toBe(1);
  });

  it('estimates longer articles as more minutes', () => {
    const short = estimateBlogReadingTimeMinutes('สั้นๆ');
    const long = estimateBlogReadingTimeMinutes('คำ '.repeat(400));
    expect(long).toBeGreaterThanOrEqual(short);
  });
});

describe('extractBlogTocHeadings', () => {
  it('extracts h2 and h3 headings with stable ids', () => {
    const markdown = `
Intro paragraph.

## การดูแลหมัด
Text

### ยาที่แนะนำ
More

## การดูแลหมัด
Dup
`;

    const headings = extractBlogTocHeadings(markdown);

    expect(headings).toEqual([
      { level: 2, text: 'การดูแลหมัด', id: 'การดูแลหมัด' },
      { level: 3, text: 'ยาที่แนะนำ', id: 'ยาที่แนะนำ' },
      { level: 2, text: 'การดูแลหมัด', id: 'การดูแลหมัด-2' },
    ]);
  });

  it('ignores h1 and h4+', () => {
    const markdown = `# Title\n## Section\n#### Deep`;
    expect(extractBlogTocHeadings(markdown)).toEqual([
      { level: 2, text: 'Section', id: 'section' },
    ]);
  });
});

describe('formatBlogReadingTimeLabel', () => {
  it('formats Thai reading time copy', () => {
    expect(formatBlogReadingTimeLabel(3)).toBe('อ่านประมาณ 3 นาที');
  });
});
