import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CartItemRow } from '@/components/organisms/CartItemRow/CartItemRow';
import { sampleCartItem } from '@/test/mocks/fixtures/cart';

vi.mock('next/image', () => ({
  default: (props: { alt: string }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={props.alt} />;
  },
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

function rowProps(
  item: typeof sampleCartItem,
  onUpdateQuantity: ReturnType<typeof vi.fn>,
  disabled = false,
) {
  return {
    item,
    disabled,
    selected: true,
    onToggleSelect: vi.fn(),
    onUpdateQuantity,
    onChangeVariant: vi.fn().mockResolvedValue(undefined),
    onRemove: vi.fn().mockResolvedValue(undefined),
  };
}

function renderRow(
  overrides: {
    quantity?: number;
    disabled?: boolean;
    onUpdateQuantity?: ReturnType<typeof vi.fn>;
  } = {},
) {
  const onUpdateQuantity = overrides.onUpdateQuantity ?? vi.fn().mockResolvedValue(undefined);
  const onRemove = vi.fn().mockResolvedValue(undefined);
  const item = {
    ...sampleCartItem,
    quantity: overrides.quantity ?? sampleCartItem.quantity,
  };

  const view = render(
    <CartItemRow {...rowProps(item, onUpdateQuantity, overrides.disabled)} onRemove={onRemove} />,
  );

  return {
    ...view,
    onUpdateQuantity,
    onRemove,
    item,
    rerenderQuantity(quantity: number) {
      view.rerender(
        <CartItemRow
          {...rowProps({ ...item, quantity }, onUpdateQuantity, overrides.disabled)}
          onRemove={onRemove}
        />,
      );
    },
  };
}

describe('CartItemRow quantity controls', () => {
  it('allows decrement at quantity 1 and requests quantity 0', async () => {
    const user = userEvent.setup();
    const { onUpdateQuantity } = renderRow({ quantity: 1 });

    const decrement = screen.getByRole('button', { name: 'ลดจำนวน' });
    expect(decrement).toBeEnabled();

    await user.click(decrement);

    expect(onUpdateQuantity).toHaveBeenCalledWith(sampleCartItem.id, 0);
  });

  it('decrements normally when quantity is greater than 1', async () => {
    const user = userEvent.setup();
    const { onUpdateQuantity } = renderRow({ quantity: 3 });

    await user.click(screen.getByRole('button', { name: 'ลดจำนวน' }));

    expect(onUpdateQuantity).toHaveBeenCalledWith(sampleCartItem.id, 2);
  });

  it('disables decrement when the row is disabled', () => {
    renderRow({ quantity: 1, disabled: true });

    expect(screen.getByRole('button', { name: 'ลดจำนวน' })).toBeDisabled();
  });

  it('accumulates rapid increment clicks to the final qty (SF-CART-020)', async () => {
    const user = userEvent.setup();
    const { onUpdateQuantity } = renderRow({ quantity: 1 });

    const increment = screen.getByRole('button', { name: 'เพิ่มจำนวน' });
    await user.click(increment);
    await user.click(increment);
    await user.click(increment);

    expect(onUpdateQuantity).toHaveBeenCalledTimes(3);
    expect(onUpdateQuantity).toHaveBeenNthCalledWith(1, sampleCartItem.id, 2);
    expect(onUpdateQuantity).toHaveBeenNthCalledWith(2, sampleCartItem.id, 3);
    expect(onUpdateQuantity).toHaveBeenNthCalledWith(3, sampleCartItem.id, 4);
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('iss-0076 does not snap the quantity back to a stale server response after rapid increments', async () => {
    const user = userEvent.setup();
    // Keep the update in flight so a newer click is still the pending intent.
    const onUpdateQuantity = vi.fn(() => new Promise<void>(() => {}));
    const { rerenderQuantity } = renderRow({ quantity: 1, onUpdateQuantity });

    const increment = screen.getByRole('button', { name: 'เพิ่มจำนวน' });
    await user.click(increment);
    await user.click(increment);
    await user.click(increment);

    expect(screen.getByText('4')).toBeInTheDocument();

    // First click's response (qty 2) arrives after the shopper has already reached 4.
    rerenderQuantity(2);

    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.queryByText('2')).not.toBeInTheDocument();
  });

  it('iss-0076 does not restore a decremented quantity when a stale server snapshot arrives', async () => {
    const user = userEvent.setup();
    const onUpdateQuantity = vi.fn(() => new Promise<void>(() => {}));
    const { rerenderQuantity } = renderRow({ quantity: 2, onUpdateQuantity });

    await user.click(screen.getByRole('button', { name: 'ลดจำนวน' }));
    await user.click(screen.getByRole('button', { name: 'ลดจำนวน' }));

    expect(screen.getByText('0')).toBeInTheDocument();

    // In-flight update still reports the previous quantity, then the line should stay at 0.
    rerenderQuantity(1);

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });

  it('formats unit price with two decimal places', () => {
    renderRow();

    expect(screen.getByText('฿890.00')).toBeInTheDocument();
  });

  it('flags out-of-stock items and disables selection (SF-CART-034)', () => {
    const onToggleSelect = vi.fn();
    const onUpdateQuantity = vi.fn().mockResolvedValue(undefined);
    const oosItem = {
      ...sampleCartItem,
      productVariant: sampleCartItem.productVariant
        ? { ...sampleCartItem.productVariant, stockQuantity: 0 }
        : null,
    };

    render(
      <CartItemRow
        item={oosItem}
        selected
        onToggleSelect={onToggleSelect}
        onUpdateQuantity={onUpdateQuantity}
        onChangeVariant={vi.fn().mockResolvedValue(undefined)}
        onRemove={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByTestId(`cart-item-oos-${oosItem.id}`)).toHaveTextContent('สินค้าหมด');
    expect(screen.getByRole('button', { name: 'ลดจำนวน' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'เพิ่มจำนวน' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /เลือก/ })).toBeDisabled();
  });
});
