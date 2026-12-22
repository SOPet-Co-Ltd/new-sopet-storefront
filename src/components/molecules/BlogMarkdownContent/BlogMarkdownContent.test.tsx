import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BlogMarkdownContent } from '@/components/molecules/BlogMarkdownContent/BlogMarkdownContent';

describe('BlogMarkdownContent', () => {
  it('renders heading elements with ids for table of contents anchors', () => {
    const markdown = `## First section\n\nParagraph one.\n\n### Nested tip\n\nParagraph two.`;

    render(<BlogMarkdownContent description={markdown} />);

    const first = screen.getByRole('heading', { level: 2, name: 'First section' });
    const nested = screen.getByRole('heading', { level: 3, name: 'Nested tip' });

    expect(first).toHaveAttribute('id', 'first-section');
    expect(nested).toHaveAttribute('id', 'nested-tip');
  });
});
