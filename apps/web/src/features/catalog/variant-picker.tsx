import type { Product, SkuView } from '../../shared/api/schema';
import { formatVnd } from '../../shared/format.ts';
import { ORDERING_OPEN } from '../../shared/shop.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Icon } from '../../shared/ui/icon.tsx';
import { OrderNotice } from '../../shared/ui/order-notice.tsx';
import { ProductImage } from '../../shared/ui/product-image.tsx';
import { Stepper } from '../../shared/ui/stepper.tsx';
import {
  canBuy,
  changeColor,
  type Choice,
  colorPicture,
  colorsOf,
  findSku,
  isSizeOffered,
  lowestPrice,
  missingPart,
  sizesOf,
} from './product-view.ts';

const MAX_QUANTITY = 1000;

type Variants = Pick<Product, 'images' | 'skus'>;

type VariantFieldsProps = {
  readonly product: Variants;
  readonly choice: Choice;
  readonly quantity: number;
  readonly onChoose: (choice: Choice) => void;
  readonly onQuantity: (quantity: number) => void;
};

type VariantPickerProps = VariantFieldsProps & {
  /** Admins look at goods but do not buy. */
  readonly readOnly: boolean;
  readonly busy: boolean;
  readonly onBuy: () => void;
  readonly onAdd: () => void;
};

/** Every choice and both buttons on the page itself. */
export function VariantPicker({ readOnly, busy, onBuy, onAdd, ...fields }: VariantPickerProps) {
  const { product, choice } = fields;
  const ready = isReady(product.skus, choice);
  return (
    <div className="picker">
      <Price skus={product.skus} choice={choice} />
      <VariantFields {...fields} />
      {!readOnly && !ORDERING_OPEN && <OrderNotice />}
      {readOnly ? (
        <p className="muted">Tài khoản quản trị chỉ xem hàng, không mua.</p>
      ) : (
        <div className="picker-buttons">
          <Button wide disabled={!ready || !ORDERING_OPEN} onClick={onBuy}>
            Mua ngay
          </Button>
          <Button look="line" wide disabled={!ready || busy} onClick={onAdd}>
            <Icon name="cartAdd" /> {busy ? 'Đang thêm…' : 'Thêm vào giỏ'}
          </Button>
        </div>
      )}
    </div>
  );
}

export function isReady(skus: readonly SkuView[], choice: Choice): boolean {
  const sku = findSku(skus, choice);
  return sku !== undefined && canBuy(sku);
}

type PriceProps = { readonly skus: readonly SkuView[]; readonly choice: Choice };

export function Price({ skus, choice }: PriceProps) {
  const sku = findSku(skus, choice);
  return (
    <p className="price" aria-live="polite">
      {sku ? formatVnd(sku.priceVnd) : `Từ ${formatVnd(lowestPrice(skus) ?? 0)}`}
    </p>
  );
}

/** Color, size and quantity. */
export function VariantFields(props: VariantFieldsProps) {
  const { product, choice, quantity, onChoose, onQuantity } = props;
  const { skus } = product;
  const sku = findSku(skus, choice);
  const colors = colorsOf(skus);
  const sizes = sizesOf(skus, choice.color);

  return (
    <>
      {colors.length > 0 && (
        <Options
          label="Màu"
          values={colors}
          chosen={choice.color}
          pictureOf={(color) => colorPicture(product, color)}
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
      {sku && canBuy(sku) && (
        <div className="picker-quantity">
          <p className="label">Số lượng</p>
          <Stepper
            label="Số lượng"
            value={quantity}
            max={Math.min(sku.available, MAX_QUANTITY)}
            onChange={onQuantity}
          />
        </div>
      )}
    </>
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
  readonly pictureOf?: (value: string) => string | undefined;
  readonly isOffered: (value: string) => boolean;
  readonly onPick: (value: string) => void;
};

/** A sold-out option is only dimmed on screen, by the owner's wish. Screen readers still hear it. */
function Options({ label, values, chosen, pictureOf, isOffered, onPick }: OptionsProps) {
  return (
    <fieldset className="options">
      <legend>{label}</legend>
      {values.map((value) => {
        const offered = isOffered(value);
        const on = value === chosen;
        const picture = pictureOf?.(value);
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
            {picture && <ProductImage src={picture} />}
            {value}
            {!offered && <span className="hidden">, hết hàng</span>}
          </button>
        );
      })}
    </fieldset>
  );
}
