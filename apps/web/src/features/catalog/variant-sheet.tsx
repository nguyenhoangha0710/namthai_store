import { type ComponentProps, useId } from 'react';
import type { SkuView } from '../../shared/api/schema';
import { formatVnd } from '../../shared/format.ts';
import { ORDERING_OPEN, SHOP } from '../../shared/shop.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Dialog } from '../../shared/ui/dialog.tsx';
import { Icon } from '../../shared/ui/icon.tsx';
import { ProductImage } from '../../shared/ui/product-image.tsx';
import { canBuy, colorPicture, findSku, imagesFor, missingPart } from './product-view.ts';
import { Price, VariantFields } from './variant-picker.tsx';

export type Purpose = 'buy' | 'add';

type BuyBarProps = {
  readonly skus: readonly SkuView[];
  readonly onOpen: (purpose: Purpose) => void;
};

/** The bar at the bottom of a phone. Its buttons open the sheet, which holds the choices. */
export function BuyBar({ skus, onOpen }: BuyBarProps) {
  const soldOut = !skus.some(canBuy);
  return (
    <div className="buy-bar">
      <a href={SHOP.zalo}>
        <Icon name="chat" /> Hỏi Zalo
      </a>
      <button
        type="button"
        aria-label="Thêm vào giỏ"
        disabled={soldOut}
        onClick={() => onOpen('add')}
      >
        <Icon name="cartAdd" /> Thêm giỏ
      </button>
      <Button wide disabled={soldOut || !ORDERING_OPEN} onClick={() => onOpen('buy')}>
        {soldOut ? 'Hết hàng' : 'Mua ngay'}
      </Button>
    </div>
  );
}

type VariantSheetProps = ComponentProps<typeof VariantFields> & {
  readonly purpose: Purpose;
  readonly busy: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
};

/** Only what is chosen and confirmed here goes into the cart or the order. */
export function VariantSheet(props: VariantSheetProps) {
  const { purpose, busy, onClose, onConfirm, ...fields } = props;
  const { product, choice, quantity } = fields;
  const totalId = useId();
  const sku = findSku(product.skus, choice);
  const ready = sku !== undefined && canBuy(sku);
  const own = choice.color === undefined ? undefined : colorPicture(product, choice.color);
  // Asked with an empty choice, so the title does not change while the customer chooses.
  const parts = missingPart(product.skus, {});

  return (
    <Dialog sheet title={`Chọn ${parts ?? 'số lượng'}`} busy={busy} onClose={onClose}>
      <button type="button" className="sheet-close" aria-label="Đóng" onClick={onClose}>
        <Icon name="close" />
      </button>
      <div className="sheet-head">
        <ProductImage src={own ?? imagesFor(product)[0]} />
        <div>
          <Price skus={product.skus} choice={choice} />
          <p className="muted">{[choice.color, choice.size].filter(Boolean).join(', ')}</p>
        </div>
      </div>
      <VariantFields {...fields} />
      <div className="sheet-confirm">
        {ready && (
          <p className="total" id={totalId}>
            Tạm tính <strong>{formatVnd(sku.priceVnd * quantity)}</strong>
          </p>
        )}
        <Button wide disabled={!ready || busy} aria-describedby={totalId} onClick={onConfirm}>
          {confirmLabel(purpose, busy)}
        </Button>
      </div>
    </Dialog>
  );
}

function confirmLabel(purpose: Purpose, busy: boolean): string {
  if (busy) return 'Đang thêm…';
  return purpose === 'buy' ? 'Mua ngay' : 'Thêm vào giỏ';
}
