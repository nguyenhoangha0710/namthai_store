import type { EntityManager } from 'typeorm';
import type { TicketLedger, TicketMovement } from '../../application/ports/ticket-ledger';
import type { Balance } from '../../domain/balance';
import type { BalanceChange } from '../../domain/ticket-movement';

export class TypeOrmTicketLedger implements TicketLedger {
  constructor(private readonly manager: EntityManager) {}

  // Always in the order of the ids, so two tickets with the same SKUs cannot block each other.
  async lock(skuIds: readonly number[]): Promise<ReadonlyMap<number, Balance>> {
    const rows = await this.manager.query<{ sku_id: string; on_hand: number; reserved: number }[]>(
      `SELECT sku_id, on_hand, reserved FROM inventory
       WHERE sku_id = ANY ($1::bigint[]) ORDER BY sku_id FOR UPDATE`,
      [skuIds],
    );
    return new Map(
      rows.map(({ sku_id, on_hand, reserved }) => [Number(sku_id), { onHand: on_hand, reserved }]),
    );
  }

  // The checks of both tables refuse a balance or an event that cannot be.
  async record(
    { kind, ticketId, actorId }: TicketMovement,
    changes: readonly BalanceChange[],
  ): Promise<void> {
    const columns = [
      changes.map(({ skuId }) => skuId),
      changes.map(({ deltaHand }) => deltaHand),
      changes.map(({ deltaHeld }) => deltaHeld),
    ];
    await this.manager.query(
      `UPDATE inventory i SET on_hand = i.on_hand + c.hand, reserved = i.reserved + c.held
       FROM unnest($1::bigint[], $2::integer[], $3::integer[]) AS c (sku_id, hand, held)
       WHERE i.sku_id = c.sku_id`,
      columns,
    );
    await this.manager.query(
      `INSERT INTO stock_events
         (sku_id, delta_hand, delta_held, ticket_id, actor_id, kind, occurred_at)
       SELECT c.*, $4, $5, $6, clock_timestamp()
       FROM unnest($1::bigint[], $2::integer[], $3::integer[]) AS c`,
      [...columns, ticketId, actorId, kind],
    );
  }
}
