import { assertSupplied, type CartLine, lineQuantity } from '../domain/cart-line';
import type { CartStore } from './ports/cart-store';
import type { SkuSupply } from './ports/sku-supply';

export class CartLineNotFoundError extends Error {}

// Locks the cart before it reads a quantity, so two devices cannot both build on the same one.
export class EditCart {
  constructor(
    private readonly carts: CartStore,
    private readonly supply: SkuSupply,
  ) {}

  async add(customerId: number, { skuId, quantity }: CartLine): Promise<void> {
    await this.carts.openLocked(customerId);
    const total = (await this.carts.quantityOf(customerId, skuId)) + quantity;
    await this.save(customerId, { skuId, quantity: lineQuantity(total, 'quantityToAdd') });
  }

  async set(customerId: number, line: CartLine): Promise<void> {
    await this.carts.lock(customerId);
    const current = await this.carts.quantityOf(customerId, line.skuId);
    if (current === 0) throw new CartLineNotFoundError();
    await this.save(customerId, line);
  }

  // Works for any line, also when the SKU is no longer on sale.
  async remove(customerId: number, skuId: number): Promise<void> {
    await this.carts.lock(customerId);
    if (!(await this.carts.remove(customerId, skuId))) throw new CartLineNotFoundError();
  }

  private async save(customerId: number, line: CartLine): Promise<void> {
    assertSupplied(line, await this.supply.of(line.skuId));
    await this.carts.save(customerId, line);
  }
}
