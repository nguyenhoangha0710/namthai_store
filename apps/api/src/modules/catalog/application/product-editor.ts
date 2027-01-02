import type { ProductChanges, ProductDetails, Sku } from '../domain/product';
import { assertProductTransition, assertSkuTransition } from '../domain/sale-status';
import { assertVariantKept, type NewSku, type SkuChanges } from '../domain/sku';
import { type LockedProduct, type ProductStore, SkuCodeTakenError } from './ports/product-store';

export class CatalogNotFoundError extends Error {}
/** It was on sale before, or other records still need it (BR-028). */
export class NotUnusedDraftError extends Error {}

/**
 * The write contract of Catalog for use cases that own the transaction.
 * Every change locks the product first, so a product on sale always keeps a SKU on sale.
 */
export class ProductEditor {
  constructor(private readonly store: ProductStore) {}

  createProduct(details: ProductDetails): Promise<number> {
    return this.store.insertProduct(details);
  }

  async updateProduct(productId: number, changes: ProductChanges): Promise<void> {
    const product = await this.lock(productId);
    assertProductTransition(
      product.status,
      changes.status ?? product.status,
      product.skus.some(isActive),
    );
    await this.store.updateProduct(productId, changes);
  }

  async addSku(productId: number, sku: NewSku): Promise<number> {
    const product = await this.lock(productId);
    assertSkuTransition('DRAFT', sku.status, product.status);
    await this.assertCodeUnused(sku.code);
    return this.store.insertSku(productId, sku);
  }

  /** Returns the product that owns the SKU. */
  async updateSku(skuId: number, { code, ...changes }: SkuChanges): Promise<number> {
    const { productId, product, sku } = await this.lockSku(skuId);
    const status = changes.status ?? sku.status;
    assertSkuTransition(sku.status, status, product.status);
    assertVariantKept(sku, changes, product.status);
    const newCode = code === sku.code ? undefined : code;
    if (newCode !== undefined) await this.assertCodeUnused(newCode);
    await this.store.updateSku(skuId, {
      ...changes,
      ...(newCode !== undefined && { code: newCode }),
    });
    const onSale = product.skus.filter(isActive);
    const stopsLast = status !== 'ACTIVE' && onSale.length === 1 && onSale[0]?.skuId === skuId;
    if (product.status === 'ACTIVE' && stopsLast) {
      await this.store.updateProduct(productId, { status: 'STOPPED' });
    }
    return productId;
  }

  /** Checks a product before its dependent records go, and returns the ids of its SKUs. */
  async prepareProductRemoval(productId: number): Promise<number[]> {
    const product = await this.lock(productId);
    if (product.status !== 'DRAFT') throw new NotUnusedDraftError();
    return product.skus.map(({ skuId }) => skuId);
  }

  removeProduct(productId: number): Promise<void> {
    return this.store.deleteProduct(productId);
  }

  async prepareSkuRemoval(skuId: number): Promise<void> {
    const { sku } = await this.lockSku(skuId);
    if (sku.status !== 'DRAFT') throw new NotUnusedDraftError();
  }

  removeSku(skuId: number): Promise<void> {
    return this.store.deleteSku(skuId);
  }

  private async lock(productId: number): Promise<LockedProduct> {
    const product = await this.store.lock(productId);
    if (!product) throw new CatalogNotFoundError();
    return product;
  }

  private async lockSku(skuId: number) {
    const productId = await this.store.productIdOfSku(skuId);
    if (productId === null) throw new CatalogNotFoundError();
    const product = await this.lock(productId);
    // Another admin may have deleted the SKU while this request waited for the lock.
    const sku = product.skus.find((candidate) => candidate.skuId === skuId);
    if (!sku) throw new CatalogNotFoundError();
    return { productId, product, sku };
  }

  // Checked before the variant, so a request that breaks both rules always gets the same answer.
  private async assertCodeUnused(code: string): Promise<void> {
    if (await this.store.isCodeUsed(code)) throw new SkuCodeTakenError();
  }
}

const isActive = ({ status }: Sku) => status === 'ACTIVE';
