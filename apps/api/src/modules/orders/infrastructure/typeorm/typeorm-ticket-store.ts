import type { NewTicket, PurchaseRequest, TicketStore } from '../../application/ports/ticket-store';
import type { Closing, Ticket } from '../../domain/ticket';
import { TypeOrmTicketReader } from './typeorm-ticket-reader';

export class TypeOrmTicketStore extends TypeOrmTicketReader implements TicketStore {
  // There is no row to lock before the first ticket exists, so the lock is on the request itself.
  // Two requests that hash alike only wait for each other.
  async findLocked({ customerId, requestKey }: PurchaseRequest): Promise<Ticket | null> {
    await this.manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [
      `ticket:${customerId}:${requestKey}`,
    ]);
    return this.findWhere('t.customer_id = $1 AND t.request_key = $2', [customerId, requestKey]);
  }

  async add({ customerId, requestKey, source, lines }: NewTicket): Promise<number> {
    const [row] = await this.manager.query<{ id: string }[]>(
      `WITH ticket AS (
         INSERT INTO tickets (customer_id, request_key, purchase_source, status, created_at)
         VALUES ($1, $2, $3, 'PENDING', clock_timestamp()) RETURNING id, customer_id, created_at
       ), event AS (
         INSERT INTO ticket_events (ticket_id, actor_id, kind, occurred_at)
         SELECT id, customer_id, 'CREATED', created_at FROM ticket
       )
       SELECT id FROM ticket`,
      [customerId, requestKey, source],
    );
    if (!row) throw new Error('The ticket was not stored');
    await this.manager.query(
      `INSERT INTO ticket_items (ticket_id, sku_id, qty, unit_price_vnd,
         code_at_sale, name_at_sale, color_at_sale, size_at_sale)
       SELECT $1, * FROM unnest($2::bigint[], $3::integer[], $4::integer[],
         $5::text[], $6::text[], $7::text[], $8::text[])`,
      [
        row.id,
        lines.map(({ skuId }) => skuId),
        lines.map(({ quantity }) => quantity),
        lines.map(({ unitPriceVnd }) => unitPriceVnd),
        lines.map(({ code }) => code),
        lines.map(({ name }) => name),
        lines.map(({ color }) => color),
        lines.map(({ size }) => size),
      ],
    );
    return Number(row.id);
  }

  // Checks the status in the write itself. Whoever commits first decides (BR-025).
  async close(
    ticketId: number,
    { status, reason }: Closing,
    actorId: number,
    ownerId?: number,
  ): Promise<boolean> {
    const rows = await this.manager.query<unknown[]>(
      `WITH ticket AS (
         UPDATE tickets SET status = $2, closed_at = greatest(created_at, clock_timestamp())
         WHERE id = $1 AND status = 'PENDING' AND customer_id = coalesce($5, customer_id)
         RETURNING id, closed_at
       )
       INSERT INTO ticket_events (ticket_id, actor_id, kind, reason, occurred_at)
       SELECT id, $3, $2, $4, closed_at FROM ticket RETURNING id`,
      [ticketId, status, actorId, reason, ownerId ?? null],
    );
    return rows.length > 0;
  }
}
