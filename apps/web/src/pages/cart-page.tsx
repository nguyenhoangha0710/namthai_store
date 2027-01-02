import { useState } from 'react';
import { CartRow } from '../features/cart/cart-row.tsx';
import { useCart, useRemoveLine, useSetQuantity } from '../features/cart/queries.ts';
import {
  findItem,
  problemOf,
  type Selection,
  setQuantity,
  summarize,
  toggle,
  unselect,
} from '../features/cart/selection.ts';
import { useCheckout } from '../features/checkout/checkout-provider.tsx';
import { findChanges } from '../features/checkout/purchase.ts';
import { isUnknownOutcome } from '../shared/api/errors.ts';
import type { CartLine } from '../shared/api/schema';
import { formatSku, formatVnd } from '../shared/format.ts';
import { ORDERING_OPEN } from '../shared/shop.ts';
import { Button, ButtonLink } from '../shared/ui/button.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { OrderNotice } from '../shared/ui/order-notice.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

export function CartPage() {
  usePageTitle('Giỏ hàng');
  const cart = useCart();
  const change = useSetQuantity();
  const remove = useRemoveLine();
  const openCheckout = useCheckout();
  const [selection, setSelection] = useState<Selection>([]);
  const [refused, setRefused] = useState<readonly number[]>([]);

  if (cart.isPending) return <Loading />;
  if (!cart.data) return <LoadError error={cart.error} onRetry={() => void cart.refetch()} />;

  const { items: lines } = cart.data;
  const inCart = new Set(lines.map((line) => line.skuId));
  const removedElsewhere = selection.filter((item) => !inCart.has(item.skuId));
  if (lines.length === 0 && removedElsewhere.length === 0) return <EmptyCart />;

  const { lineCount, unitCount, totalVnd, blocked } = summarize(selection, lines);
  const failure = change.error ?? remove.error;
  const busy = change.isPending || remove.isPending;

  const startOver = () => {
    setRefused([]);
    change.reset();
    remove.reset();
  };

  const changeQuantity = (line: CartLine, quantity: number) => {
    startOver();
    const onSuccess = () => setSelection((now) => setQuantity(now, line.skuId, quantity));
    change.mutate({ skuId: line.skuId, quantity }, { onSuccess });
  };

  const removeLine = (line: CartLine) => {
    startOver();
    const onSuccess = () => setSelection((now) => unselect(now, line.skuId));
    remove.mutate(line.skuId, { onSuccess });
  };

  const buy = () => {
    startOver();
    openCheckout({
      source: 'CART',
      items: selection,
      changes: findChanges(selection, lines),
      onRefused: ({ skuIds }) => setRefused(skuIds),
    });
  };

  return (
    <div className="container">
      <h1>Giỏ hàng</h1>
      {refused.length > 0 && (
        <Notice title="Chưa đặt được" tone="bad">
          {explainRefused(refused, selection, lines)} Giỏ hàng giữ nguyên.
        </Notice>
      )}
      {failure && (
        <Notice title="Chưa đổi được giỏ" tone="bad">
          {isUnknownOutcome(failure)
            ? 'Shop chưa trả lời. Xem lại số lượng bên dưới rồi thử lại.'
            : 'Shop không còn đủ hàng hoặc đã ngừng bán. Số lượng bên dưới là số mới nhất.'}
        </Notice>
      )}
      <div className="cart">
        <ul className="cart-lines">
          {lines.map((line) => (
            <CartRow
              key={line.skuId}
              line={line}
              selected={findItem(selection, line.skuId)}
              busy={busy}
              onToggle={() => setSelection(toggle(selection, line))}
              onQuantity={(quantity) => changeQuantity(line, quantity)}
              onRemove={() => removeLine(line)}
            />
          ))}
          {removedElsewhere.map((item) => (
            <li key={item.skuId} className="cart-row cart-row-gone">
              <input
                type="checkbox"
                checked
                aria-label={`Chọn ${item.name} ${item.code}`}
                onChange={() => setSelection(unselect(selection, item.skuId))}
              />
              <div className="cart-info">
                <strong>{item.name}</strong>
                <span className="muted">{formatSku(item)}</span>
                <span>Đã bị xóa khỏi giỏ ở nơi khác. Bỏ chọn nếu bạn không mua nữa.</span>
              </div>
            </li>
          ))}
        </ul>
        <aside className="box">
          <h2>Phần đã chọn</h2>
          <p className="pair">
            <span>{lineCount} dòng</span>
            <span>{unitCount} sản phẩm</span>
          </p>
          <p className="total" aria-live="polite">
            <span>Tổng tiền</span>
            <strong>{formatVnd(totalVnd)}</strong>
          </p>
          <Button
            wide
            disabled={!ORDERING_OPEN || lineCount === 0 || blocked || busy}
            onClick={buy}
          >
            Đặt mua
          </Button>
          {!ORDERING_OPEN && <OrderNotice />}
          {ORDERING_OPEN && lineCount === 0 && <p className="muted">Đánh dấu sản phẩm muốn mua.</p>}
          {blocked && <p className="muted">Có dòng không đủ hàng. Giảm số lượng hoặc bỏ chọn.</p>}
        </aside>
      </div>
    </div>
  );
}

function EmptyCart() {
  return (
    <Message page title="Giỏ hàng đang trống" text="Chọn sản phẩm rồi bấm Thêm vào giỏ.">
      <ButtonLink to="/san-pham">Xem sản phẩm</ButtonLink>
    </Message>
  );
}

function explainRefused(
  skuIds: readonly number[],
  selection: Selection,
  lines: readonly CartLine[],
): string {
  return skuIds
    .map((skuId) => {
      const item = findItem(selection, skuId);
      const line = lines.find((row) => row.skuId === skuId);
      const name = item ? `${item.name} ${item.code}` : 'Một sản phẩm';
      if (!line) return `${name} không còn đủ hàng.`;
      const problem = problemOf(line, item?.quantity ?? line.quantity);
      if (problem === 'stopped') return `${name} đã ngừng bán.`;
      return line.available > 0 ? `${name} chỉ còn ${line.available}.` : `${name} đã hết hàng.`;
    })
    .join(' ');
}
