import type { ManagedSku } from '../manage-skus';
import type { StockedPage, StockedProduct, StockedSku } from '../stocked-product';

// These name every field of the contract, so a new internal field cannot leak to customers.
export function toPublicProduct(product: StockedProduct) {
  return { ...productFields(product), status: 'ACTIVE', skus: product.skus.map(skuFields) };
}

export function toPublicPage({ items, page, limit, total }: StockedPage) {
  return { items: items.map(toPublicProduct), page, limit, total };
}

export function toAdminProduct(product: StockedProduct) {
  const { productId, status } = product;
  const skus = product.skus.map((sku) => toAdminSku({ ...sku, productId }));
  return { ...productFields(product), status, skus };
}

export function toAdminPage({ items, page, limit, total }: StockedPage) {
  return { items: items.map(toAdminProduct), page, limit, total };
}

export function toAdminSku(sku: ManagedSku) {
  return { ...skuFields(sku), status: sku.status, productId: sku.productId };
}

function productFields(product: StockedProduct) {
  const { productId, name, description, categoryId, sportIds, images } = product;
  return { productId, name, description, categoryId, sportIds, images };
}

function skuFields({ skuId, code, color, size, priceVnd, available, sellable }: StockedSku) {
  return { skuId, code, color, size, priceVnd, available, sellable };
}
