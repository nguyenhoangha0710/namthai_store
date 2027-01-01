import type { Ticket, TicketLine, TicketSummary } from '../../../modules/orders/domain/ticket';
import type { PlacedOrder } from '../place-order';
import type { CustomerTicket, TicketList } from '../view-tickets';

// These name every field of the contract, so a new internal field cannot leak.
export function toPlacedOrder({ ticketId, status, totalVnd }: PlacedOrder) {
  return { ticketId, status, totalVnd };
}

export function toTicketPage({ items, page, limit, total }: TicketList) {
  return { items: items.map(toSummary), page, limit, total };
}

export function toTicket(ticket: Ticket) {
  const { lines, rejectionReason } = ticket;
  return { ...toSummary(ticket), items: lines.map(toLine), rejectionReason };
}

export function toAdminTicket(ticket: CustomerTicket) {
  const { customerId, customerEmail } = ticket;
  return { ...toTicket(ticket), customerId, customerEmail };
}

export function toClosedTicket({ ticketId, status, closedAt, rejectionReason }: Ticket) {
  const closed = { ticketId, status, closedAt: toTime(closedAt) };
  return rejectionReason === null ? closed : { ...closed, reason: rejectionReason };
}

function toSummary({ ticketId, status, source, createdAt, closedAt, totalVnd }: TicketSummary) {
  return {
    ticketId,
    status,
    purchaseSource: source,
    createdAt: toTime(createdAt),
    closedAt: toTime(closedAt),
    totalVnd,
  };
}

function toLine({ skuId, code, name, color, size, quantity, unitPriceVnd }: TicketLine) {
  return { skuId, code, name, color, size, quantity, unitPriceVnd };
}

function toTime(time: Date | null): string | null {
  return time?.toISOString() ?? null;
}
