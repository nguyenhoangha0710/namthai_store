import type { Page } from '../../../../shared/page';
import type { Ticket, TicketStatus, TicketSummary } from '../../domain/ticket';

export type TicketPage = { readonly tickets: readonly TicketSummary[]; readonly total: number };

export interface TicketReader {
  /** Any ticket, or only one of this customer when ownerId is given. */
  find(ticketId: number, ownerId?: number): Promise<Ticket | null>;

  /** Newest first. */
  findOwn(customerId: number, page: Page): Promise<TicketPage>;

  /** Oldest first, so nobody waits longer than needed. */
  findQueue(status: TicketStatus, page: Page): Promise<TicketPage>;
}
