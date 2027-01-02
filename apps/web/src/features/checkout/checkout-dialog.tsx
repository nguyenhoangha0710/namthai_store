import { Link } from 'react-router';
import { formatSku, formatVnd } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Dialog } from '../../shared/ui/dialog.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { MOCK_ORDER_TEXT } from '../tickets/labels.ts';
import { type Purchase, totalOf, withNewPrices } from './purchase.ts';

type CheckoutDialogProps = {
  readonly purchase: Purchase;
  readonly onConfirm: () => void;
  readonly onRetry: () => void;
  readonly onClose: () => void;
};

export function CheckoutDialog({ purchase, onConfirm, onRetry, onClose }: CheckoutDialogProps) {
  const { step } = purchase;
  const changes = step === 'review' ? purchase.changes : [];
  const items = withNewPrices(purchase.items, changes);
  const changed = changes.length > 0;
  const nameOf = new Map(items.map((item) => [item.skuId, `${item.name} ${item.code}`]));

  return (
    <Dialog title="Kiểm tra trước khi đặt" busy={step === 'sending'} onClose={onClose}>
      {changed && (
        <Notice title="Giá vừa thay đổi" tone="bad">
          {changes.map(({ skuId, expectedPrice, currentPrice }) => (
            <span key={skuId} className="block">
              {nameOf.get(skuId)}: giá cũ {formatVnd(expectedPrice)}, giá mới{' '}
              {formatVnd(currentPrice)}.
            </span>
          ))}
        </Notice>
      )}
      {step === 'review' && purchase.error && (
        <Notice title="Chưa đặt được" tone="bad">
          {purchase.error}
        </Notice>
      )}
      {step === 'unknown' && (
        <Notice title="Chưa rõ kết quả" tone="bad">
          Shop chưa trả lời nên phiếu có thể đã được tạo. Bấm Thử lại, shop sẽ không tạo thêm phiếu
          thứ hai. Bạn cũng có thể xem{' '}
          <Link to="/phieu-cua-toi" onClick={onClose}>
            Phiếu của tôi
          </Link>
          .
        </Notice>
      )}
      <ul className="lines">
        {items.map((item) => (
          <li key={item.skuId}>
            <div>
              <strong>{item.name}</strong>
              <span className="muted">
                {formatSku(item)}. {formatVnd(item.expectedPrice)} × {item.quantity}
              </span>
            </div>
            <strong>{formatVnd(item.expectedPrice * item.quantity)}</strong>
          </li>
        ))}
      </ul>
      <p className="total">
        <span>{changed ? 'Tổng mới' : 'Tổng tiền'}</span>
        <strong>{formatVnd(totalOf(items))}</strong>
      </p>
      <Notice title="Đơn mô phỏng">{MOCK_ORDER_TEXT}</Notice>
      {step === 'unknown' ? (
        <Button wide onClick={onRetry}>
          Thử lại
        </Button>
      ) : (
        <Button wide disabled={step === 'sending'} onClick={onConfirm}>
          {confirmLabel(step === 'sending', changed)}
        </Button>
      )}
      <Button look="line" wide disabled={step === 'sending'} onClick={onClose}>
        Quay lại
      </Button>
    </Dialog>
  );
}

function confirmLabel(sending: boolean, changed: boolean): string {
  if (sending) return 'Đang đặt…';
  return changed ? 'Đồng ý giá mới' : 'Xác nhận đặt mua';
}
