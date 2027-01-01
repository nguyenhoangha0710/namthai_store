import { adjust, type Adjustment, type Balance } from '../domain/balance';
import type { RecordedAdjustment, StockLedger } from './ports/stock-ledger';

export type CompletedAdjustment = Adjustment & RecordedAdjustment & { readonly balance: Balance };

export class StockNotFoundError extends Error {}

export class AdjustInventory {
  constructor(private readonly ledger: StockLedger) {}

  // Judges the balance only once it is locked, so a reservation made meanwhile still counts.
  async execute(
    skuId: number,
    adjustment: Adjustment,
    actorId: number,
  ): Promise<CompletedAdjustment> {
    const current = await this.ledger.lock(skuId);
    if (!current) throw new StockNotFoundError();
    const balance = adjust(current, adjustment);
    await this.ledger.saveOnHand(skuId, balance.onHand);
    const recorded = await this.ledger.record(skuId, adjustment, actorId);
    return { ...adjustment, ...recorded, balance };
  }
}
