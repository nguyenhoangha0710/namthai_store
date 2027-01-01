import type { Transactions } from '../../../../database/transactions';
import {
  CompletedTickets,
  type Period,
  type SalesTotals,
} from '../../application/ports/completed-tickets';

type TotalsRow = {
  readonly tickets: string;
  readonly units: string;
  readonly total_vnd: string;
};

export class TypeOrmCompletedTickets extends CompletedTickets {
  constructor(private readonly transactions: Transactions) {
    super();
  }

  // Each line counts once, but a ticket with many lines is still one ticket.
  total({ from, before }: Period): Promise<SalesTotals> {
    return this.transactions.read(async (manager) => {
      const [row] = await manager.query<TotalsRow[]>(
        `SELECT count(DISTINCT t.id) AS tickets, coalesce(sum(i.qty), 0) AS units,
           coalesce(sum(i.qty::bigint * i.unit_price_vnd), 0) AS total_vnd
         FROM tickets t JOIN ticket_items i ON i.ticket_id = t.id
         WHERE t.status = 'COMPLETED' AND t.closed_at >= $1 AND t.closed_at < $2`,
        [from, before],
      );
      return {
        ticketCount: Number(row?.tickets),
        unitCount: Number(row?.units),
        totalVnd: Number(row?.total_vnd),
      };
    });
  }
}
