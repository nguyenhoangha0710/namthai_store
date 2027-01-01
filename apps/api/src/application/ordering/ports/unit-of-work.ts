import type { CheckOutCart } from '../../../modules/cart/application/check-out-cart';
import type { OfferKeeper } from '../../../modules/catalog/application/ports/offer-reader';
import type { AccountDirectory } from '../../../modules/identity/application/ports/account-directory';
import type { MoveTicketGoods } from '../../../modules/inventory/application/move-ticket-goods';
import type { TicketReader } from '../../../modules/orders/application/ports/ticket-reader';
import type { TicketStore } from '../../../modules/orders/application/ports/ticket-store';

export type ReadScope = {
  readonly tickets: TicketReader;
  readonly accounts: AccountDirectory;
};

export type WriteScope = {
  readonly tickets: TicketStore;
  readonly offers: OfferKeeper;
  readonly goods: MoveTicketGoods;
  readonly cart: CheckOutCart;
};

/** Both methods throw ServiceUnavailableError when storage fails. Other errors pass through. */
export interface UnitOfWork {
  /** Every query inside sees the same moment. */
  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T>;

  /**
   * Commits ticket, stock and cart together, or nothing when work throws.
   * May run work again from the start after everything was undone.
   */
  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T>;
}
