import type { EntityManager } from 'typeorm';
import type { RecordedAdjustment, StockLedger } from '../../application/ports/stock-ledger';
import type { Adjustment, Balance } from '../../domain/balance';

export class TypeOrmStockLedger implements StockLedger {
  constructor(private readonly manager: EntityManager) {}

  async lock(skuId: number): Promise<Balance | null> {
    const [row] = await this.manager.query<{ on_hand: number; reserved: number }[]>(
      'SELECT on_hand, reserved FROM inventory WHERE sku_id = $1 FOR UPDATE',
      [skuId],
    );
    return row ? { onHand: row.on_hand, reserved: row.reserved } : null;
  }

  async saveOnHand(skuId: number, onHand: number): Promise<void> {
    await this.manager.query('UPDATE inventory SET on_hand = $2 WHERE sku_id = $1', [
      skuId,
      onHand,
    ]);
  }

  // The time is taken under the lock, so the history of a SKU is in the order it happened.
  async record(
    skuId: number,
    { delta, reason }: Adjustment,
    actorId: number,
  ): Promise<RecordedAdjustment> {
    const [row] = await this.manager.query<{ id: string; occurred_at: Date }[]>(
      `INSERT INTO stock_events (sku_id, actor_id, kind, delta_hand, delta_held, reason, occurred_at)
       VALUES ($1, $2, 'ADJUST', $3, 0, $4, clock_timestamp())
       RETURNING id, occurred_at`,
      [skuId, actorId, delta, reason],
    );
    if (!row) throw new Error('The stock event was not stored');
    return { eventId: Number(row.id), occurredAt: row.occurred_at };
  }
}
