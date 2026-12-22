import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProductDescriptionContent } from '@/components/molecules/ProductMarkdownContent/ProductMarkdownContent';

const require = createRequire(import.meta.url);

/** Safari before 16.4 throws SyntaxError when a pattern contains lookbehind. */
function compileLikeOldSafari(pattern: string): RegExp {
  if (/\(\?<[=!]/.test(pattern)) {
    throw new SyntaxError(`Invalid regular expression: /${pattern}/: invalid group specifier name`);
  }
  return new RegExp(pattern);
}

const OLD_SAFARI_EMAIL_PATTERN = '(?<=^|\\s|\\p{P}|\\p{S})([-\\.\\w+]+)@([-\\w]+(?:\\.[-\\w]+)+)';

describe('iOS < 16.4 product markdown lookbehind', () => {
  it('crashes on the old autolink pattern the way Safari 16.3 did', () => {
    expect(() => compileLikeOldSafari(OLD_SAFARI_EMAIL_PATTERN)).toThrow(/invalid group specifier/);
  });

  it('the installed autolink package has no lookbehind, so old Safari can load it', () => {
    const entryPath = require.resolve('mdast-util-gfm-autolink-literal');
    const source = readFileSync(entryPath.replace(/index\.js$/, 'lib/index.js'), 'utf8');

    expect(source).not.toMatch(/\(\?<[=!]/);
    expect(() => compileLikeOldSafari('([-\\.\\w+]+)@([-\\w]+(?:\\.[-\\w]+)+)')).not.toThrow();
  });

  it('renders a product description that contains an email without throwing', () => {
    render(
      <ProductDescriptionContent description="สอบถามได้ที่ support@sopet.org หรือ https://sopet.org/help" />,
    );

    expect(screen.getByTestId('product-markdown-content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'support@sopet.org' })).toHaveAttribute(
      'href',
      'mailto:support@sopet.org',
    );
    expect(screen.queryByTestId('product-markdown-fallback')).not.toBeInTheDocument();
  });
});
