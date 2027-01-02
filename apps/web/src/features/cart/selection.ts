import type { CartLine } from '../../shared/api/schema';

/** What the customer ticked on this device: the quantity and price they saw at that moment. */
export type PurchaseItem = Pick<CartLine, 'skuId' | 'name' | 'code' | 'color' | 'size'> & {
  readonly quantity: number;
  readonly expectedPrice: number;
};
export type Selection = readonly PurchaseItem[];

export const toPurchaseItem = (line: CartLine): PurchaseItem => ({
  skuId: line.skuId,
  name: line.name,
  code: line.code,
  color: line.color,
  size: line.size,
  quantity: line.quantity,
  expectedPrice: line.priceVnd,
});

export const findItem = (selection: Selection, skuId: number): PurchaseItem | undefined =>
  selection.find((item) => item.skuId === skuId);

export const unselect = (selection: Selection, skuId: number): Selection =>
  selection.filter((item) => item.skuId !== skuId);

export function toggle(selection: Selection, line: CartLine): Selection {
  return findItem(selection, line.skuId)
    ? unselect(selection, line.skuId)
    : [...selection, toPurchaseItem(line)];
}

/** Only for a change made on this device. Another device never changes what is ticked here. */
export function setQuantity(selection: Selection, skuId: number, quantity: number): Selection {
  return selection.map((item) => (item.skuId === skuId ? { ...item, quantity } : item));
}

export type Problem = 'stopped' | 'sold-out' | 'short';

type Stock = Pick<CartLine, 'sellable' | 'available'>;

export function problemOf(stock: Stock, quantity: number): Problem | undefined {
  if (!stock.sellable) return 'stopped';
  if (stock.available === 0) return 'sold-out';
  return stock.available < quantity ? 'short' : undefined;
}

/** Everything here follows from the ticks and the cart, so none of it is stored (FR-29). */
export function summarize(selection: Selection, lines: readonly CartLine[]) {
  const lineOf = new Map(lines.map((line) => [line.skuId, line]));
  let unitCount = 0;
  let totalVnd = 0;
  let blocked = false;
  for (const { skuId, quantity, expectedPrice } of selection) {
    const line = lineOf.get(skuId);
    unitCount += quantity;
    totalVnd += quantity * (line?.priceVnd ?? expectedPrice);
    blocked ||= line !== undefined && problemOf(line, quantity) !== undefined;
  }
  return { lineCount: selection.length, unitCount, totalVnd, blocked };
}
