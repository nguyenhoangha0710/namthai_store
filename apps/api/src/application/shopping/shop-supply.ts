import type { SkuSupply } from '../../modules/cart/application/ports/sku-supply';
import type { Supply } from '../../modules/cart/domain/cart-line';
import type { OfferReader } from '../../modules/catalog/application/ports/offer-reader';
import type { StockReader } from '../../modules/inventory/application/ports/stock';

// Answers Cart from Catalog and Inventory.
export class ShopSupply implements SkuSupply {
  constructor(
    private readonly offers: OfferReader,
    private readonly stock: StockReader,
  ) {}

  // A draft and a SKU that does not exist look the same to customers (CART-Q2).
  async of(skuId: number): Promise<Supply> {
    const offers = await this.offers.findOffers([skuId]);
    const available = await this.stock.available([skuId]);
    return {
      sellable: offers.get(skuId)?.sellable ?? false,
      available: available.get(skuId) ?? 0,
    };
  }
}
