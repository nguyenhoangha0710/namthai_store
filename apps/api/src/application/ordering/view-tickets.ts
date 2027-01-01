import type { Ticket, TicketStatus, TicketSummary } from '../../modules/orders/domain/ticket';
import type { Page } from '../../shared/page';
import type { UnitOfWork } from './ports/unit-of-work';

/** There is no such ticket, or it belongs to somebody else. Both must look the same (BR-009). */
export class TicketNotFoundError extends Error {}

export type TicketList = Page & {
  readonly items: readonly TicketSummary[];
  readonly total: number;
};

export type CustomerTicket = Ticket & { readonly customerEmail: string };

export class ViewTickets {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  getOwn(ticketId: number, customerId: number): Promise<Ticket> {
    return this.unitOfWork.read(async ({ tickets }) => {
      const ticket = await tickets.find(ticketId, customerId);
      if (!ticket) throw new TicketNotFoundError();
      return ticket;
    });
  }

  // The address is the current one, so the ticket keeps no copy of it (ORD-Q6).
  getAny(ticketId: number): Promise<CustomerTicket> {
    return this.unitOfWork.read(async ({ tickets, accounts }) => {
      const ticket = await tickets.find(ticketId);
      if (!ticket) throw new TicketNotFoundError();
      const customerEmail = await accounts.findEmail(ticket.customerId);
      if (customerEmail === null) throw new Error(`Ticket ${ticketId} has no customer`);
      return { ...ticket, customerEmail };
    });
  }

  listOwn(customerId: number, page: Page): Promise<TicketList> {
    return this.unitOfWork.read(async ({ tickets }) => {
      const found = await tickets.findOwn(customerId, page);
      return { ...page, items: found.tickets, total: found.total };
    });
  }

  listQueue(status: TicketStatus, page: Page): Promise<TicketList> {
    return this.unitOfWork.read(async ({ tickets }) => {
      const found = await tickets.findQueue(status, page);
      return { ...page, items: found.tickets, total: found.total };
    });
  }
}
