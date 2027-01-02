import type { SkuView } from '../../shared/api/schema';
import { formatVnd } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Stepper } from '../../shared/ui/stepper.tsx';
import {
  canBuy,
  changeColor,
  type Choice,
  colorsOf,
  findSku,
  isSizeOffered,
  lowestPrice,
  missingPart,
  sizesOf,
} from './product-view.ts';

const MAX_QUANTITY = 1000;

type VariantPickerProps = {
  readonly skus: readonly SkuView[];
  readonly choice: Choice;
  readonly quantity: number;
  /** Admins look at goods but do not buy. */
  readonly readOnly: boolean;
  readonly busy: boolean;
  readonly onChoose: (choice: Choice) => void;
  readonly onQuantity: (quantity: number) => void;
  readonly onBuy: () => void;
  readonly onAdd: () => void;
};

export function VariantPicker(props: VariantPickerProps) {
  const { skus, choice, quantity, readOnly, busy, onChoose, onQuantity, onBuy, onAdd } = props;
  const sku = findSku(skus, choice);
  const colors = colorsOf(skus);
  const sizes = sizesOf(skus, choice.color);
  const ready = sku !== undefined && canBuy(sku);

  return (
    <div className="picker">
      <p className="price" aria-live="polite">
        {sku ? formatVnd(sku.priceVnd) : `Từ ${formatVnd(lowestPrice(skus) ?? 0)}`}
      </p>
      {colors.length > 0 && (
        <Options
          label="Màu"
          values={colors}
          chosen={choice.color}
          isOffered={(color) => skus.some((item) => item.color === color && canBuy(item))}
          onPick={(color) => onChoose(changeColor(skus, choice, color))}
        />
      )}
      {sizes.length > 0 && (
        <Options
          label="Size"
          values={sizes}
          chosen={choice.size}
          isOffered={(size) => isSizeOffered(skus, size, choice.color)}
          onPick={(size) => onChoose({ ...choice, size })}
        />
      )}
      <p className="picker-note" role="status">
        {describe(skus, choice, sku)}
      </p>
      {ready && (
        <>
          <p className="label">Số lượng</p>
          <Stepper
            label="Số lượng"
            value={quantity}
            max={Math.min(sku.available, MAX_QUANTITY)}
            onChange={onQuantity}
          />
        </>
      )}
      {readOnly ? (
        <p className="muted">Tài khoản quản trị chỉ xem hàng, không mua.</p>
      ) : (
        <div className="picker-buttons">
          <Button wide disabled={!ready} onClick={onBuy}>
            Mua ngay
          </Button>
          <Button look="line" wide disabled={!ready || busy} onClick={onAdd}>
            {busy ? 'Đang thêm…' : 'Thêm vào giỏ'}
          </Button>
        </div>
      )}
    </div>
  );
}

function describe(skus: readonly SkuView[], choice: Choice, sku: SkuView | undefined): string {
  const missing = missingPart(skus, choice);
  if (missing) return `Chọn ${missing} để mua`;
  if (!sku) return 'Shop không có loại này. Chọn lại màu hoặc size.';
  if (canBuy(sku)) return `Mã ${sku.code}. Còn ${sku.available}`;
  const name = choice.size ? `Size ${choice.size}` : 'Sản phẩm này';
  return `Mã ${sku.code}. ${name} đã hết hàng`;
}

type OptionsProps = {
  readonly label: string;
  readonly values: readonly string[];
  readonly chosen: string | undefined;
  readonly isOffered: (value: string) => boolean;
  readonly onPick: (value: string) => void;
};

/** A sold-out option is only dimmed on screen, by the owner's wish. Screen readers still hear it. */
function Options({ label, values, chosen, isOffered, onPick }: OptionsProps) {
  return (
    <fieldset className="options">
      <legend>{label}</legend>
      {values.map((value) => {
        const offered = isOffered(value);
        const on = value === chosen;
        return (
          <button
            key={value}
            type="button"
            className={['chip', on && 'chip-on', !offered && !on && 'chip-out']
              .filter(Boolean)
              .join(' ')}
            aria-pressed={on}
            onClick={() => onPick(value)}
          >
            {value}
            {!offered && <span className="hidden">, hết hàng</span>}
          </button>
        );
      })}
    </fieldset>
  );
}
