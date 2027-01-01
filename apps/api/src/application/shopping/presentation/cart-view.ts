import type { PricedCart, PricedLine } from '../my-cart';

// Names every field of the contract, so a new internal field cannot leak to customers.
export function toCart({ items, totalVnd }: PricedCart) {
  return { items: items.map(toLine), totalVnd };
}

function toLine(line: PricedLine) {
  const { skuId, productId, code, name, color, size, imageRef } = line;
  const { priceVnd, available, sellable, quantity } = line;
  return {
    skuId,
    productId,
    code,
    name,
    color,
    size,
    imageRef,
    priceVnd,
    available,
    sellable,
    quantity,
  };
}
