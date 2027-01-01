import { InvalidFieldError } from '../../../shared/text';

const MAX_QUANTITY = 1_000;

export type CartLine = { readonly skuId: number; readonly quantity: number };

/** What the shop can sell of one SKU right now. */
export type Supply = { readonly sellable: boolean; readonly available: number };

export class SkuUnavailableError extends Error {
  constructor(readonly skuId: number) {
    super();
  }
}

export class InsufficientStockError extends Error {
  constructor(readonly skuId: number) {
    super();
  }
}

// The field is the one the customer sent, so the answer can name it.
export function lineQuantity(value: number, field: string): number {
  if (!Number.isInteger(value) || value < 1 || value > MAX_QUANTITY) {
    throw new InvalidFieldError(field);
  }
  return value;
}

// A cart reserves nothing (BR-003). This only refuses what could not be bought at this moment.
export function assertSupplied({ skuId, quantity }: CartLine, supply: Supply): void {
  if (!supply.sellable) throw new SkuUnavailableError(skuId);
  if (quantity > supply.available) throw new InsufficientStockError(skuId);
}
