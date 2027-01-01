import type { SkuOffer } from '../../modules/catalog/application/ports/offer-reader';
import type { PurchaseRequest } from '../../modules/orders/application/ports/ticket-store';
import { assertAgreed, type Purchase } from '../../modules/orders/domain/purchase';
import {
  type TicketLine,
  type TicketStatus,
  totalOf,
  wasCreatedBy,
} from '../../modules/orders/domain/ticket';
import type { UnitOfWork, WriteScope } from './ports/unit-of-work';

export type PlacedOrder = {
  readonly ticketId: number;
  readonly status: TicketStatus;
  readonly totalVnd: number;
  /** False when an earlier copy of the same request had already created the ticket. */
  readonly created: boolean;
};

/** The same key came with another purchase. */
export class RequestKeyReusedError extends Error {}

// Looks for the ticket before anything else. Cart, prices and stock may have changed since the
// first copy of the request succeeded, and must not matter then (ADR-004).
export class PlaceOrder {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  execute(request: PurchaseRequest, purchase: Purchase): Promise<PlacedOrder> {
    return this.unitOfWork.write(async (scope) => {
      const ticket = await scope.tickets.findLocked(request);
      if (!ticket) return buy(request, purchase, scope);
      if (!wasCreatedBy(ticket, purchase)) throw new RequestKeyReusedError();
      const { ticketId, status, totalVnd } = ticket;
      return { ticketId, status, totalVnd, created: false };
    });
  }
}

// Locks Catalog, then Inventory, then the cart. Every other use case keeps to this order.
async function buy(
  request: PurchaseRequest,
  purchase: Purchase,
  { tickets, offers, goods, cart }: WriteScope,
): Promise<PlacedOrder> {
  const { customerId } = request;
  const current = await offers.lockOffers(purchase.lines.map(({ skuId }) => skuId));
  assertAgreed(purchase, current);
  const lines = purchase.lines.map(({ skuId, quantity }) =>
    snapshot(current.get(skuId) as SkuOffer, quantity),
  );
  const ticketId = await tickets.add({ ...request, source: purchase.source, lines });
  await goods.execute({ kind: 'RESERVE', ticketId, actorId: customerId }, lines);
  if (purchase.source === 'CART') await cart.execute(customerId, lines);
  return { ticketId, status: 'PENDING', totalVnd: totalOf(lines), created: true };
}

function snapshot(offer: SkuOffer, quantity: number): TicketLine {
  const { skuId, code, name, color, size, priceVnd } = offer;
  return { skuId, code, name, color, size, quantity, unitPriceVnd: priceVnd };
}
