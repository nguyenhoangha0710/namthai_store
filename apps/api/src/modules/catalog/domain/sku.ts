import { InvalidFieldError, singleLine } from '../../../shared/text';
import type { Sku } from './product';
import { InvalidCatalogStateError, type SaleStatus } from './sale-status';

const CODE = /^[A-Z0-9][A-Z0-9._-]{0,49}$/;
const MAX_OPTION_LENGTH = 50;
const MIN_PRICE_VND = 1;
const MAX_PRICE_VND = 1_000_000_000;

export type NewSku = Omit<Sku, 'skuId'>;

// Only the fields that are present change.
export type SkuChanges = Partial<NewSku>;

export function skuCode(value: string): string {
  const code = value.trim().toUpperCase();
  if (!CODE.test(code)) throw new InvalidFieldError('code');
  return code;
}

// Null means the option does not apply, for example a roll of tape without a size.
export function skuOption(value: string | null, field: 'color' | 'size'): string | null {
  return value === null ? null : singleLine(value, MAX_OPTION_LENGTH, field);
}

export function skuPrice(value: number): number {
  if (!Number.isInteger(value) || value < MIN_PRICE_VND || value > MAX_PRICE_VND) {
    throw new InvalidFieldError('priceVnd');
  }
  return value;
}

type Variant = Pick<Sku, 'color' | 'size'>;

// Carts point at a SKU, not at a color and size. Once customers could choose it, another variant
// needs another SKU, or a cart would order what its owner never confirmed (CAT-Q18).
export function assertVariantKept(
  sku: Variant & Pick<Sku, 'status'>,
  changes: Partial<Variant>,
  productStatus: SaleStatus,
): void {
  if (sku.status === 'DRAFT' || productStatus === 'DRAFT') return;
  const changed = (['color', 'size'] as const).some((field) => {
    const next = changes[field];
    return next !== undefined && toOptionKey(next) !== toOptionKey(sku[field]);
  });
  if (changed) throw new InvalidCatalogStateError();
}

// "Trắng" and "trắng" are the same variant (CAT-Q6). An option is never empty, so '' means none.
export function toOptionKey(option: string | null): string {
  return option?.toLowerCase() ?? '';
}
