import type { PurchaseSource } from '../../domain/purchase';
import type { Closing, Ticket, TicketLine } from '../../domain/ticket';
import type { TicketReader } from './ticket-reader';

/** Identifies one attempt to buy. Two customers may use the same key. */
export type PurchaseRequest = { readonly customerId: number; readonly requestKey: string };

export type NewTicket = PurchaseRequest & {
  readonly source: PurchaseSource;
  readonly lines: readonly TicketLine[];
};

/** Writes inside one transaction that the caller opened. */
export interface TicketStore extends TicketReader {
  /** Makes the same request wait until the transaction ends, then finds the ticket it created. */
  findLocked(request: PurchaseRequest): Promise<Ticket | null>;

  /** Stores a pending ticket with its first event and returns its id. */
  add(ticket: NewTicket): Promise<number>;

  /** Closes the ticket and records who did it. False when it was not pending, or not found. */
  close(ticketId: number, closing: Closing, actorId: number, ownerId?: number): Promise<boolean>;
}
