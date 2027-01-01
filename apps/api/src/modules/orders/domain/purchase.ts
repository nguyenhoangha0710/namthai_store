import { InvalidFieldError } from '../../../shared/text';

const MAX_QUANTITY = 1_000;
const MAX_LINES = 100;

export const PURCHASE_SOURCES = ['BUY_NOW', 'CART'] as const;
export type PurchaseSource = (typeof PURCHASE_SOURCES)[number];

/** One SKU with the price the customer agreed to. */
export type PurchaseLine = {
  readonly skuId: number;
  readonly quantity: number;
  readonly expectedPrice: number;
};

/** What a customer asked to buy. Lines are in SKU order, one for each SKU. */
export type Purchase = {
  readonly source: PurchaseSource;
  readonly lines: readonly PurchaseLine[];
};

export type PriceChange = {
  readonly skuId: number;
  readonly expectedPrice: number;
  readonly currentPrice: number;
};

export class SkusUnavailableError extends Error {
  constructor(readonly skuIds: readonly number[]) {
    super();
  }
}

export class PriceChangedError extends Error {
  constructor(
    readonly changes: readonly PriceChange[],
    readonly newTotalVnd: number,
  ) {
    super();
  }
}

// The names of the fields are those the customer sent, so the answer can point at one.
export function purchase(source: PurchaseSource, lines: readonly PurchaseLine[]): Purchase {
  const maxLines = source === 'BUY_NOW' ? 1 : MAX_LINES;
  if (lines.length === 0 || lines.length > maxLines) throw new InvalidFieldError('items');
  const seen = new Set<number>();
  for (const [index, { skuId, quantity, expectedPrice }] of lines.entries()) {
    const field = (name: string) => `items[${index}].${name}`;
    if (seen.has(skuId)) throw new InvalidFieldError(field('skuId'));
    seen.add(skuId);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new InvalidFieldError(field('quantity'));
    }
    if (!Number.isSafeInteger(expectedPrice) || expectedPrice < 0) {
      throw new InvalidFieldError(field('expectedPrice'));
    }
  }
  return { source, lines: lines.toSorted((one, other) => one.skuId - other.skuId) };
}

/** What the shop sells right now. A SKU that is missing or not sellable cannot be bought. */
export type Offers = ReadonlyMap<number, { readonly priceVnd: number; readonly sellable: boolean }>;

// Each refusal names every line it applies to (ORD-Q2).
export function assertAgreed({ lines }: Purchase, offers: Offers): void {
  const unavailable = lines.filter(({ skuId }) => !offers.get(skuId)?.sellable);
  if (unavailable.length > 0) throw new SkusUnavailableError(unavailable.map(({ skuId }) => skuId));

  const priced = lines.map((line) => ({
    ...line,
    currentPrice: offers.get(line.skuId)?.priceVnd ?? line.expectedPrice,
  }));
  const changes = priced
    .filter(({ expectedPrice, currentPrice }) => expectedPrice !== currentPrice)
    .map(({ skuId, expectedPrice, currentPrice }) => ({ skuId, expectedPrice, currentPrice }));
  if (changes.length === 0) return;
  const total = priced.reduce((sum, line) => sum + line.currentPrice * line.quantity, 0);
  throw new PriceChangedError(changes, total);
}
