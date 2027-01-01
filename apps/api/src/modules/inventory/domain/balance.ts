import { InvalidFieldError, singleLine } from '../../../shared/text';

const MAX_DELTA = 1_000_000;
const MAX_ON_HAND = 1_000_000;
const MAX_REASON_LENGTH = 500;

/** Always 0 <= reserved <= onHand (BR-013). */
export type Balance = { readonly onHand: number; readonly reserved: number };

/** A manual change: a positive delta brings goods in, a negative one takes them out. */
export type Adjustment = { readonly delta: number; readonly reason: string };

export class BelowReservedError extends Error {}

export const EMPTY_BALANCE: Balance = { onHand: 0, reserved: 0 };

export function availableOf({ onHand, reserved }: Balance): number {
  return onHand - reserved;
}

export function adjustment(delta: number, reason: string): Adjustment {
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > MAX_DELTA) {
    throw new InvalidFieldError('delta');
  }
  return { delta, reason: singleLine(reason, MAX_REASON_LENGTH, 'reason') };
}

// Goods that customers already reserved cannot be taken out (BR-017).
export function adjust(balance: Balance, { delta }: Adjustment): Balance {
  const onHand = balance.onHand + delta;
  if (onHand < balance.reserved) throw new BelowReservedError();
  if (onHand > MAX_ON_HAND) throw new InvalidFieldError('delta');
  return { ...balance, onHand };
}
