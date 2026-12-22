'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

type ProductMarkdownErrorBoundaryProps = {
  description: string;
  children: ReactNode;
};

export class ProductMarkdownErrorBoundary extends Component<
  ProductMarkdownErrorBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <p data-testid="product-markdown-fallback" className="whitespace-pre-wrap">
          {this.props.description}
        </p>
      );
    }
    return this.props.children;
  }
}
