import type { CartLine } from '../../modules/cart/domain/cart-line';
import type { SkuOffer } from '../../modules/catalog/application/ports/offer-reader';
import type { ReadScope, UnitOfWork, WriteScope } from './ports/unit-of-work';

export type PricedLine = SkuOffer & CartLine & { readonly available: number };

export type PricedCart = { readonly items: readonly PricedLine[]; readonly totalVnd: number };

// The caller passes the customer of the session, so nobody can name the cart of someone else.
export class MyCart {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  get(customerId: number): Promise<PricedCart> {
    return this.unitOfWork.read((scope) => readCart(customerId, scope));
  }

  add(customerId: number, line: CartLine): Promise<PricedCart> {
    return this.change(customerId, ({ editor }) => editor.add(customerId, line));
  }

  set(customerId: number, line: CartLine): Promise<PricedCart> {
    return this.change(customerId, ({ editor }) => editor.set(customerId, line));
  }

  remove(customerId: number, skuId: number): Promise<PricedCart> {
    return this.change(customerId, ({ editor }) => editor.remove(customerId, skuId));
  }

  private change(
    customerId: number,
    edit: (scope: WriteScope) => Promise<void>,
  ): Promise<PricedCart> {
    return this.unitOfWork.write(async (scope) => {
      await edit(scope);
      return readCart(customerId, scope);
    });
  }
}

// Shows every line at the current price, also those that cannot be bought now (CART-Q6).
async function readCart(customerId: number, scope: ReadScope): Promise<PricedCart> {
  const lines = await scope.carts.lines(customerId);
  const skuIds = lines.map(({ skuId }) => skuId);
  const offers = await scope.offers.findOffers(skuIds);
  const available = await scope.stock.available(skuIds);
  const items = lines.map((line) => {
    const offer = offers.get(line.skuId);
    if (!offer) throw new Error(`SKU ${line.skuId} is in a cart but not in the catalog`);
    return { ...offer, ...line, available: available.get(line.skuId) ?? 0 };
  });
  const totalVnd = items.reduce((total, { priceVnd, quantity }) => total + priceVnd * quantity, 0);
  return { items, totalVnd };
}
