import { type FormEvent, useState } from 'react';
import { hasCode } from '../../shared/api/errors.ts';
import type { Balance } from '../../shared/api/schema';
import { formatNumber, formatVariant } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Dialog } from '../../shared/ui/dialog.tsx';
import { TextField } from '../../shared/ui/field.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { explain, fieldError, refusedField } from './explain.ts';
import { useAdjustStock } from './queries.ts';
import { readQuantity } from './rules.ts';

const MAX_MOVE = 1_000_000;

type StockDialogProps = {
  readonly balance: Balance;
  readonly onDone: (title: string, text: string) => void;
  readonly onClose: () => void;
};

export function StockDialog({ balance, onDone, onClose }: StockDialogProps) {
  const { skuId, code, productName, onHand, reserved, available } = balance;
  const [incoming, setIncoming] = useState(true);
  const [problems, setProblems] = useState<{ quantity?: string; reason?: string }>({});
  const adjust = useAdjustStock(skuId);
  const label = incoming ? 'Nhập kho' : 'Xuất kho';
  const tooMany = `Đang giữ ${formatNumber(reserved)} cho phiếu chờ nên chỉ xuất được tối đa ${formatNumber(available)}.`;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const quantity = readQuantity(String(data.get('quantity')), MAX_MOVE);
    const reason = String(data.get('reason')).trim();
    const overdrawn = !incoming && quantity !== undefined && quantity > available;
    const found = {
      quantity: overdrawn
        ? tooMany
        : quantity === undefined
          ? 'Nhập số nguyên từ 1 đến 1.000.000.'
          : undefined,
      reason: reason === '' ? 'Nhập lý do.' : undefined,
    };
    setProblems(found);
    if (quantity === undefined || found.quantity || found.reason) return;
    adjust.mutate(
      { delta: incoming ? quantity : -quantity, reason },
      {
        onSuccess: ({ balance: now }) =>
          onDone(
            incoming
              ? `Đã nhập ${formatNumber(quantity)} vào ${code}`
              : `Đã xuất ${formatNumber(quantity)} khỏi ${code}`,
            `Hiện có ${formatNumber(now.onHand)}, có thể bán ${formatNumber(now.available)}.`,
          ),
      },
    );
  };

  const { error } = adjust;
  const quantityError =
    problems.quantity ?? (hasCode(error, 'BELOW_RESERVED') ? tooMany : fieldError(error, 'delta'));
  const general = error && !refusedField(error) && !hasCode(error, 'BELOW_RESERVED');

  return (
    <Dialog title={`Nhập, xuất ${code}`} busy={adjust.isPending} onClose={onClose}>
      <p className="muted">
        {[productName, formatVariant(balance)].filter((part) => part !== '').join(', ')}
      </p>
      <dl className="numbers">
        <div>
          <dt>Hiện có</dt>
          <dd>{formatNumber(onHand)}</dd>
        </div>
        <div>
          <dt>Đang giữ</dt>
          <dd>{formatNumber(reserved)}</dd>
        </div>
        <div>
          <dt>Có thể bán</dt>
          <dd>{formatNumber(available)}</dd>
        </div>
      </dl>
      <form onSubmit={submit} noValidate>
        {general && (
          <Notice title="Chưa lưu được" tone="bad">
            {explain(error)}
          </Notice>
        )}
        <fieldset className="inline-radios">
          <legend className="hidden">Nhập hay xuất</legend>
          <label className="radio">
            <input
              type="radio"
              name="direction"
              checked={incoming}
              onChange={() => setIncoming(true)}
            />
            Nhập kho
          </label>
          <label className="radio">
            <input
              type="radio"
              name="direction"
              checked={!incoming}
              onChange={() => setIncoming(false)}
            />
            Xuất kho
          </label>
        </fieldset>
        <TextField label="Số lượng" name="quantity" inputMode="numeric" error={quantityError} />
        <TextField
          label="Lý do"
          name="reason"
          maxLength={500}
          hint="Bắt buộc, tối đa 500 ký tự."
          error={problems.reason ?? fieldError(error, 'reason')}
        />
        <Button type="submit" wide disabled={adjust.isPending}>
          {adjust.isPending ? 'Đang lưu…' : label}
        </Button>
        <Button look="line" wide disabled={adjust.isPending} onClick={onClose}>
          Quay lại
        </Button>
      </form>
    </Dialog>
  );
}
