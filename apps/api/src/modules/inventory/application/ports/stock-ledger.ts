import type { Adjustment, Balance } from '../../domain/balance';

export type RecordedAdjustment = { readonly eventId: number; readonly occurredAt: Date };

/** Writes inside one transaction that the caller opened. */
export interface StockLedger {
  /** Reads the balance and keeps others from changing it until the transaction ends. */
  lock(skuId: number): Promise<Balance | null>;

  saveOnHand(skuId: number, onHand: number): Promise<void>;

  record(skuId: number, adjustment: Adjustment, actorId: number): Promise<RecordedAdjustment>;
}
