import type { Balance } from '../../domain/balance';
import type { BalanceChange, TicketMovementKind } from '../../domain/ticket-movement';

export type TicketMovement = {
  readonly kind: TicketMovementKind;
  readonly ticketId: number;
  readonly actorId: number;
};

/** Writes inside one transaction that the caller opened. */
export interface TicketLedger {
  /** Reads the balances and keeps others from changing them until the transaction ends. */
  lock(skuIds: readonly number[]): Promise<ReadonlyMap<number, Balance>>;

  /** Changes the locked balances and records one event for each SKU. */
  record(movement: TicketMovement, changes: readonly BalanceChange[]): Promise<void>;
}
