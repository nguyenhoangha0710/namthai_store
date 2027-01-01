import type { CartLine } from '../domain/cart-line';
import type { CartStore } from './ports/cart-store';

// Another device may have changed the cart since the customer chose, so this works on the latest
// one and never brings a line back (BR-029).
export class CheckOutCart {
  constructor(private readonly carts: CartStore) {}

  async execute(customerId: number, bought: readonly CartLine[]): Promise<void> {
    await this.carts.lock(customerId);
    await this.carts.subtract(customerId, bought);
  }
}
