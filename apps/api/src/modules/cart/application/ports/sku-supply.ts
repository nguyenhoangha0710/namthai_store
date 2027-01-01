import type { Supply } from '../../domain/cart-line';

/** Catalog and Inventory know the answer. Cart never calls them itself (ADR-002). */
export interface SkuSupply {
  /** A SKU that does not exist is not sellable. */
  of(skuId: number): Promise<Supply>;
}
