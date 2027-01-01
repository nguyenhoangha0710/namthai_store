import type { EntityManager } from 'typeorm';
import type { Page } from '../../../../shared/page';
import type { TicketPage, TicketReader } from '../../application/ports/ticket-reader';
import type { PurchaseSource } from '../../domain/purchase';
import {
  type Ticket,
  type TicketLine,
  type TicketStatus,
  type TicketSummary,
  totalOf,
} from '../../domain/ticket';

type TicketRow = {
  readonly id: string;
  readonly customer_id: string;
  readonly status: TicketStatus;
  readonly purchase_source: PurchaseSource;
  readonly created_at: Date;
  readonly closed_at: Date | null;
};

type LineRow = {
  readonly sku_id: string;
  readonly code_at_sale: string;
  readonly name_at_sale: string;
  readonly color_at_sale: string | null;
  readonly size_at_sale: string | null;
  readonly qty: number;
  readonly unit_price_vnd: number;
};

const COLUMNS = 't.id, t.customer_id, t.status, t.purchase_source, t.created_at, t.closed_at';

export class TypeOrmTicketReader implements TicketReader {
  constructor(protected readonly manager: EntityManager) {}

  find(ticketId: number, ownerId?: number): Promise<Ticket | null> {
    return ownerId === undefined
      ? this.findWhere('t.id = $1', [ticketId])
      : this.findWhere('t.id = $1 AND t.customer_id = $2', [ticketId, ownerId]);
  }

  findOwn(customerId: number, page: Page): Promise<TicketPage> {
    return this.findPage('customer_id', customerId, 'DESC', page);
  }

  findQueue(status: TicketStatus, page: Page): Promise<TicketPage> {
    return this.findPage('status', status, 'ASC', page);
  }

  protected async findWhere(condition: string, values: unknown[]): Promise<Ticket | null> {
    const [row] = await this.manager.query<(TicketRow & { reason: string | null })[]>(
      `SELECT ${COLUMNS}, e.reason
       FROM tickets t LEFT JOIN ticket_events e ON e.ticket_id = t.id AND e.kind = 'REJECTED'
       WHERE ${condition}`,
      values,
    );
    if (!row) return null;
    const lines = await this.manager.query<LineRow[]>(
      `SELECT sku_id, code_at_sale, name_at_sale, color_at_sale, size_at_sale, qty, unit_price_vnd
       FROM ticket_items WHERE ticket_id = $1 ORDER BY sku_id`,
      [row.id],
    );
    return toTicket(row, lines.map(toLine));
  }

  // The column and the direction are fixed by the callers above.
  private async findPage(
    column: 'customer_id' | 'status',
    value: number | string,
    direction: 'ASC' | 'DESC',
    { page, limit }: Page,
  ): Promise<TicketPage> {
    const [count] = await this.manager.query<{ total: string }[]>(
      `SELECT count(*) AS total FROM tickets WHERE ${column} = $1`,
      [value],
    );
    const rows = await this.manager.query<(TicketRow & { total_vnd: string })[]>(
      `SELECT ${COLUMNS},
         (SELECT sum(i.qty::bigint * i.unit_price_vnd) FROM ticket_items i
          WHERE i.ticket_id = t.id) AS total_vnd
       FROM tickets t WHERE t.${column} = $1
       ORDER BY t.created_at ${direction}, t.id ${direction} LIMIT $2 OFFSET $3`,
      [value, limit, (page - 1) * limit],
    );
    return {
      tickets: rows.map((row) => toSummary(row, Number(row.total_vnd))),
      total: Number(count?.total),
    };
  }
}

function toSummary(row: TicketRow, totalVnd: number): TicketSummary {
  return {
    ticketId: Number(row.id),
    status: row.status,
    source: row.purchase_source,
    createdAt: row.created_at,
    closedAt: row.closed_at,
    totalVnd,
  };
}

function toTicket(row: TicketRow & { reason: string | null }, lines: TicketLine[]): Ticket {
  return {
    ...toSummary(row, totalOf(lines)),
    customerId: Number(row.customer_id),
    lines,
    rejectionReason: row.reason,
  };
}

function toLine(row: LineRow): TicketLine {
  return {
    skuId: Number(row.sku_id),
    code: row.code_at_sale,
    name: row.name_at_sale,
    color: row.color_at_sale,
    size: row.size_at_sale,
    quantity: row.qty,
    unitPriceVnd: row.unit_price_vnd,
  };
}
