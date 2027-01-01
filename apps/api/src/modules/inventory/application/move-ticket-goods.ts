import { assertAvailable, changesOf, type TicketGoods } from '../domain/ticket-movement';
import type { TicketLedger, TicketMovement } from './ports/ticket-ledger';

// Reserves, releases or hands over the goods of one ticket. The ticket must be stored already.
export class MoveTicketGoods {
  constructor(private readonly ledger: TicketLedger) {}

  async execute(movement: TicketMovement, goods: readonly TicketGoods[]): Promise<void> {
    const balances = await this.ledger.lock(goods.map(({ skuId }) => skuId));
    if (movement.kind === 'RESERVE') assertAvailable(goods, balances);
    await this.ledger.record(movement, changesOf(movement.kind, goods));
  }
}
