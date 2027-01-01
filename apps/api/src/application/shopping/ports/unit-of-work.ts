import type { EditCart } from '../../../modules/cart/application/edit-cart';
import type { CartReader } from '../../../modules/cart/application/ports/cart-store';
import type { OfferReader } from '../../../modules/catalog/application/ports/offer-reader';
import type { StockReader } from '../../../modules/inventory/application/ports/stock';

export type ReadScope = {
  readonly carts: CartReader;
  readonly offers: OfferReader;
  readonly stock: StockReader;
};

export type WriteScope = ReadScope & { readonly editor: EditCart };

/** Both methods throw ServiceUnavailableError when storage fails. Other errors pass through. */
export interface UnitOfWork {
  /** Every query inside sees the same moment. */
  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T>;

  /** Commits the change of the cart, or nothing when work throws. */
  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T>;
}
