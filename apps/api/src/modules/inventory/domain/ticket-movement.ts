import { availableOf, type Balance, EMPTY_BALANCE } from './balance';

export type TicketMovementKind = 'RESERVE' | 'RELEASE' | 'FULFILL';

export type TicketGoods = { readonly skuId: number; readonly quantity: number };

export type BalanceChange = {
  readonly skuId: number;
  readonly deltaHand: number;
  readonly deltaHeld: number;
};

export class StockShortageError extends Error {
  constructor(readonly skuIds: readonly number[]) {
    super();
  }
}

// Goods stay on hand until the customer has them, so only a fulfilled ticket takes them out.
const EFFECTS: Readonly<Record<TicketMovementKind, { hand: number; held: number }>> = {
  RESERVE: { hand: 0, held: 1 },
  RELEASE: { hand: 0, held: -1 },
  FULFILL: { hand: -1, held: -1 },
};

export function changesOf(
  kind: TicketMovementKind,
  goods: readonly TicketGoods[],
): readonly BalanceChange[] {
  const { hand, held } = EFFECTS[kind];
  return goods.map(({ skuId, quantity }) => ({
    skuId,
    deltaHand: hand * quantity,
    deltaHeld: held * quantity,
  }));
}

// Every line or nothing (BR-015). The error names all SKUs that are short.
export function assertAvailable(
  goods: readonly TicketGoods[],
  balances: ReadonlyMap<number, Balance>,
): void {
  const short = goods.filter(
    ({ skuId, quantity }) => quantity > availableOf(balances.get(skuId) ?? EMPTY_BALANCE),
  );
  if (short.length > 0) throw new StockShortageError(short.map(({ skuId }) => skuId));
}
