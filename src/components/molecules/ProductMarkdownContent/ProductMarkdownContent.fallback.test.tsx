import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-markdown', () => ({
  default: function ThrowingMarkdown() {
    throw new Error('Invalid regular expression: lookbehind');
  },
}));

import { ProductDescriptionContent } from '@/components/molecules/ProductMarkdownContent/ProductMarkdownContent';

describe('ProductDescriptionContent markdown failure', () => {
  it('shows the description as plain text when markdown throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<ProductDescriptionContent description="Plain product description." />);

    expect(screen.getByTestId('product-markdown-fallback')).toHaveTextContent(
      'Plain product description.',
    );
    expect(screen.queryByTestId('product-markdown-content')).not.toBeInTheDocument();
    spy.mockRestore();
  });
});
