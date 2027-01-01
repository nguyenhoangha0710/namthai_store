import {
  CANCELLATION,
  type Closing,
  CONFIRMATION,
  type Ticket,
  type TicketStatus,
  wasClosedBy,
} from '../../modules/orders/domain/ticket';
import type { UnitOfWork } from './ports/unit-of-work';
import { TicketNotFoundError } from './view-tickets';

/** Somebody else closed the ticket first, or it was rejected for another reason. */
export class TicketAlreadyClosedError extends Error {
  constructor(readonly status: TicketStatus) {
    super();
  }
}

export class CloseTicket {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  cancel(ticketId: number, customerId: number): Promise<Ticket> {
    return this.close(ticketId, CANCELLATION, customerId, customerId);
  }

  confirm(ticketId: number, adminId: number): Promise<Ticket> {
    return this.close(ticketId, CONFIRMATION, adminId);
  }

  reject(ticketId: number, rejection: Closing, adminId: number): Promise<Ticket> {
    return this.close(ticketId, rejection, adminId);
  }

  // Only the request that really closed the ticket moves the goods.
  private close(
    ticketId: number,
    closing: Closing,
    actorId: number,
    ownerId?: number,
  ): Promise<Ticket> {
    return this.unitOfWork.write(async ({ tickets, goods }) => {
      const closed = await tickets.close(ticketId, closing, actorId, ownerId);
      const ticket = await tickets.find(ticketId, ownerId);
      if (!ticket) throw new TicketNotFoundError();
      if (closed) {
        const kind = closing.status === 'COMPLETED' ? 'FULFILL' : 'RELEASE';
        await goods.execute({ kind, ticketId, actorId }, ticket.lines);
      } else if (!wasClosedBy(ticket, closing)) {
        throw new TicketAlreadyClosedError(ticket.status);
      }
      return ticket;
    });
  }
}
