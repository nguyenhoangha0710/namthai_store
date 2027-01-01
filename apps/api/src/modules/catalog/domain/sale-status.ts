export const SALE_STATUSES = ['DRAFT', 'ACTIVE', 'STOPPED'] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

/** The requested status cannot follow the current one. */
export class InvalidCatalogStateError extends Error {}
export class ProductRequiresActiveSkuError extends Error {}

// Once customers could see a product, it never becomes a draft again (CAT-Q9).
export function assertProductTransition(
  from: SaleStatus,
  to: SaleStatus,
  hasActiveSku: boolean,
): void {
  if (from === to) return;
  if (to === 'DRAFT' || (from === 'DRAFT' && to === 'STOPPED')) {
    throw new InvalidCatalogStateError();
  }
  if (to === 'ACTIVE' && !hasActiveSku) throw new ProductRequiresActiveSkuError();
}

// A new SKU starts from DRAFT. While the product is a draft nobody has seen its SKUs (CAT-Q10).
export function assertSkuTransition(
  from: SaleStatus,
  to: SaleStatus,
  productStatus: SaleStatus,
): void {
  if (from === to) return;
  const skipsSale = from === 'DRAFT' && to === 'STOPPED';
  const returnsToDraft = to === 'DRAFT' && productStatus !== 'DRAFT';
  if (skipsSale || returnsToDraft) throw new InvalidCatalogStateError();
}
