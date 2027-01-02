import type { CreateTicket, PriceChanged } from '../../shared/api/schema';
import type { PurchaseItem } from '../cart/selection.ts';

export type PurchaseSource = CreateTicket['purchaseSource'];
export type PriceChange = PriceChanged['changes'][number];

/** One attempt to buy. A repeat sends this same key and body, whatever prices do meanwhile. */
export type Attempt = { readonly key: string; readonly body: CreateTicket };

type Order = { readonly source: PurchaseSource; readonly items: readonly PurchaseItem[] };

export type Purchase = Order &
  (
    | {
        readonly step: 'review';
        /** New prices the customer has not agreed to yet. */
        readonly changes: readonly PriceChange[];
        readonly error?: string;
      }
    | { readonly step: 'sending'; readonly attempt: Attempt }
    | { readonly step: 'unknown'; readonly attempt: Attempt }
  );

export type PurchaseEvent =
  | { readonly type: 'start'; readonly order: Order; readonly changes: readonly PriceChange[] }
  | { readonly type: 'confirm'; readonly key: string }
  | { readonly type: 'price-changed'; readonly changes: readonly PriceChange[] }
  | { readonly type: 'failed'; readonly error: string }
  | { readonly type: 'answer-lost' }
  | { readonly type: 'retry' }
  | { readonly type: 'end' };

export function purchaseReducer(
  state: Purchase | undefined,
  event: PurchaseEvent,
): Purchase | undefined {
  if (event.type === 'start') {
    // An attempt without an answer may already be a ticket, so it has to be settled first.
    if (state && state.step !== 'review') return state;
    return { ...event.order, step: 'review', changes: event.changes };
  }
  if (!state) return state;
  const { source, items } = state;
  switch (event.type) {
    case 'confirm': {
      if (state.step !== 'review') return state;
      const agreed = withNewPrices(items, state.changes);
      const attempt = { key: event.key, body: toBody(source, agreed) };
      return { source, items: agreed, step: 'sending', attempt };
    }
    case 'price-changed':
      return { source, items, step: 'review', changes: event.changes };
    case 'failed':
      return { source, items, step: 'review', changes: [], error: event.error };
    case 'answer-lost':
      return state.step === 'sending' ? { ...state, step: 'unknown' } : state;
    case 'retry':
      return state.step === 'unknown' ? { ...state, step: 'sending' } : state;
    case 'end':
      return undefined;
  }
}

export const totalOf = (items: readonly PurchaseItem[]): number =>
  items.reduce((sum, item) => sum + item.quantity * item.expectedPrice, 0);

export function withNewPrices(
  items: readonly PurchaseItem[],
  changes: readonly PriceChange[],
): PurchaseItem[] {
  const priceOf = new Map(changes.map((change) => [change.skuId, change.currentPrice]));
  return items.map((item) => ({
    ...item,
    expectedPrice: priceOf.get(item.skuId) ?? item.expectedPrice,
  }));
}

/** Compares the prices the customer saw with the ones on screen now. */
export function findChanges(
  items: readonly PurchaseItem[],
  current: readonly { readonly skuId: number; readonly priceVnd: number }[],
): PriceChange[] {
  const priceOf = new Map(current.map(({ skuId, priceVnd }) => [skuId, priceVnd]));
  return items.flatMap(({ skuId, expectedPrice }) => {
    const currentPrice = priceOf.get(skuId) ?? expectedPrice;
    return currentPrice === expectedPrice ? [] : [{ skuId, expectedPrice, currentPrice }];
  });
}

const toBody = (purchaseSource: PurchaseSource, items: readonly PurchaseItem[]): CreateTicket => ({
  purchaseSource,
  items: items.map(({ skuId, quantity, expectedPrice }) => ({ skuId, quantity, expectedPrice })),
});
