import { Link } from 'react-router';
import type { CartLine } from '../../shared/api/schema';
import { formatSku, formatVnd } from '../../shared/format.ts';
import { Icon } from '../../shared/ui/icon.tsx';
import { ProductImage } from '../../shared/ui/product-image.tsx';
import { Stepper } from '../../shared/ui/stepper.tsx';
import { problemOf, type PurchaseItem } from './selection.ts';

const MAX_QUANTITY = 1000;

type CartRowProps = {
  readonly line: CartLine;
  /** What was ticked here, which can differ from the cart after a change on another device. */
  readonly selected: PurchaseItem | undefined;
  readonly busy: boolean;
  readonly onToggle: () => void;
  readonly onQuantity: (quantity: number) => void;
  readonly onRemove: () => void;
};

export function CartRow({ line, selected, busy, onToggle, onQuantity, onRemove }: CartRowProps) {
  const { name, code, quantity, available, priceVnd } = line;
  const problem = problemOf(line, quantity);
  const buyable = problem === undefined || problem === 'short';
  const problemText = {
    stopped: 'Ngừng bán',
    'sold-out': 'Hết hàng',
    short: `Chỉ còn ${available}`,
  };

  return (
    <li className="cart-row">
      <input
        type="checkbox"
        checked={selected !== undefined}
        disabled={!buyable && !selected}
        aria-label={`Chọn ${name} ${code}`}
        onChange={onToggle}
      />
      <Link to={`/san-pham/${line.productId}`} className="cart-picture" tabIndex={-1} aria-hidden>
        <ProductImage src={line.imageRef} />
      </Link>
      <div className="cart-info">
        <Link to={`/san-pham/${line.productId}`}>
          <strong>{name}</strong>
        </Link>
        <span className="muted">{formatSku(line)}</span>
        <span>{formatVnd(priceVnd)}</span>
        {problem && <strong>{problemText[problem]}</strong>}
        {selected && selected.quantity !== quantity && (
          <span>
            Bạn đang chọn {selected.quantity}, giỏ hiện có {quantity}.
          </span>
        )}
      </div>
      <Stepper
        label={`Số lượng ${name} ${code}`}
        value={quantity}
        max={buyable ? Math.min(available, MAX_QUANTITY) : 1}
        disabled={busy || !buyable}
        onChange={onQuantity}
      />
      <strong className="cart-amount">{formatVnd(priceVnd * quantity)}</strong>
      <button
        type="button"
        className="icon-button"
        title="Xóa"
        disabled={busy}
        aria-label={`Xóa ${name} ${code}`}
        onClick={onRemove}
      >
        <Icon name="trash" />
      </button>
    </li>
  );
}
