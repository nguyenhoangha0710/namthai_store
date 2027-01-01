import type { ProductDetails, ProductChanges, Sku } from '../../domain/product';
import type { SaleStatus } from '../../domain/sale-status';
import type { NewSku, SkuChanges } from '../../domain/sku';

export type LockedProduct = { readonly status: SaleStatus; readonly skus: readonly Sku[] };

/** Writes inside one transaction that the caller opened. */
export interface ProductStore {
  /** Blocks other writers of this product until the transaction ends, then reads it. */
  lock(productId: number): Promise<LockedProduct | null>;

  productIdOfSku(skuId: number): Promise<number | null>;

  /** Stores a draft. Throws InvalidFieldError for an unknown category, sport or image SKU. */
  insertProduct(details: ProductDetails): Promise<number>;

  /** Throws InvalidFieldError for an unknown category, sport or image SKU. */
  updateProduct(productId: number, changes: ProductChanges): Promise<void>;

  /** Throws CatalogReferencedError when other records still need the product or its SKUs. */
  deleteProduct(productId: number): Promise<void>;

  /** Tells whether any SKU has or had this code. */
  isCodeUsed(code: string): Promise<boolean>;

  /** Throws SkuCodeTakenError or VariantExistsError, even when two requests race. */
  insertSku(productId: number, sku: NewSku): Promise<number>;

  /** A new code closes the current one. Throws SkuCodeTakenError or VariantExistsError. */
  updateSku(skuId: number, changes: SkuChanges): Promise<void>;

  /** Also deletes the images of this SKU. Throws CatalogReferencedError. */
  deleteSku(skuId: number): Promise<void>;
}

export class SkuCodeTakenError extends Error {}
export class VariantExistsError extends Error {}
export class CatalogReferencedError extends Error {}
