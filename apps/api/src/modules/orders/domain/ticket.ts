import { singleLine } from '../../../shared/text';
import type { Purchase, PurchaseSource } from './purchase';

const MAX_REASON_LENGTH = 500;

export const TICKET_STATUSES = ['PENDING', 'COMPLETED', 'CANCELLED', 'REJECTED'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export type FinalStatus = Exclude<TicketStatus, 'PENDING'>;

/** A SKU as it was when the customer bought it. Later changes in the catalog never reach it. */
export type TicketLine = {
  readonly skuId: number;
  readonly code: string;
  readonly name: string;
  readonly color: string | null;
  readonly size: string | null;
  readonly quantity: number;
  readonly unitPriceVnd: number;
};

export type TicketSummary = {
  readonly ticketId: number;
  readonly status: TicketStatus;
  readonly source: PurchaseSource;
  readonly createdAt: Date;
  /** Null while the ticket is pending. */
  readonly closedAt: Date | null;
  readonly totalVnd: number;
};

/** Lines are in SKU order. */
export type Ticket = TicketSummary & {
  readonly customerId: number;
  readonly lines: readonly TicketLine[];
  readonly rejectionReason: string | null;
};

/** The one step a pending ticket can take. Only a rejection has a reason. */
export type Closing = { readonly status: FinalStatus; readonly reason: string | null };

export const CANCELLATION: Closing = { status: 'CANCELLED', reason: null };
export const CONFIRMATION: Closing = { status: 'COMPLETED', reason: null };

export function rejection(reason: string): Closing {
  return { status: 'REJECTED', reason: singleLine(reason, MAX_REASON_LENGTH, 'reason') };
}

export function totalOf(lines: readonly TicketLine[]): number {
  return lines.reduce((total, { unitPriceVnd, quantity }) => total + unitPriceVnd * quantity, 0);
}

// Repeating a request that succeeded is not a conflict, unless the reason is another one.
export function wasClosedBy({ status, rejectionReason }: Ticket, closing: Closing): boolean {
  return status === closing.status && rejectionReason === closing.reason;
}

// Compares with the prices of the ticket, because the catalog may have changed since.
export function wasCreatedBy(ticket: Ticket, { source, lines }: Purchase): boolean {
  return (
    ticket.source === source &&
    ticket.lines.length === lines.length &&
    ticket.lines.every(({ skuId, quantity, unitPriceVnd }, index) => {
      const asked = lines[index];
      return (
        skuId === asked?.skuId &&
        quantity === asked.quantity &&
        unitPriceVnd === asked.expectedPrice
      );
    })
  );
}
