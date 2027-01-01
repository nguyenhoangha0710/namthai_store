import type { CartLine } from '../../domain/cart-line';

export interface CartReader {
  /** In the order the SKUs were added. Empty when the customer has no cart yet. */
  lines(customerId: number): Promise<readonly CartLine[]>;
}

/** Writes inside one transaction that the caller opened. */
export interface CartStore extends CartReader {
  /** Creates the cart when it is missing. Other devices wait until the transaction ends. */
  openLocked(customerId: number): Promise<void>;

  /** Like openLocked, but leaves a missing cart missing. */
  lock(customerId: number): Promise<void>;

  /** Zero when the SKU is not in the cart. */
  quantityOf(customerId: number, skuId: number): Promise<number>;

  /** Adds a line at the end, or changes the quantity of the line where it is. */
  save(customerId: number, line: CartLine): Promise<void>;

  /** False when there was no such line. */
  remove(customerId: number, skuId: number): Promise<boolean>;

  /** Takes off at most what is there. A line that reaches zero goes, a missing one stays away. */
  subtract(customerId: number, lines: readonly CartLine[]): Promise<void>;
}
