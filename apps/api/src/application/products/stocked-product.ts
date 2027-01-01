import type { Product, Sku } from '../../modules/catalog/domain/product';
import { CatalogNotFoundError } from '../../modules/catalog/application/product-editor';
import type { StockReader } from '../../modules/inventory/application/ports/stock';
import type { ReadScope } from './ports/unit-of-work';

export type StockedSku = Sku & { readonly available: number; readonly sellable: boolean };
export type StockedProduct = Omit<Product, 'skus'> & { readonly skus: readonly StockedSku[] };

export type StockedPage = {
  readonly items: readonly StockedProduct[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
};

// Asks Inventory once for the whole list, so the page size does not change the query count.
export async function withStock(
  products: readonly Product[],
  stock: StockReader,
): Promise<StockedProduct[]> {
  const skuIds = products.flatMap(({ skus }) => skus.map(({ skuId }) => skuId));
  const available = await stock.available(skuIds);
  return products.map((product) => ({
    ...product,
    skus: product.skus.map((sku) => ({
      ...sku,
      available: available.get(sku.skuId) ?? 0,
      sellable: product.status === 'ACTIVE' && sku.status === 'ACTIVE',
    })),
  }));
}

export async function readStockedProduct(
  productId: number,
  { products, stock }: ReadScope,
  view: (product: Product) => Product | null = (product) => product,
): Promise<StockedProduct> {
  const found = await products.find(productId);
  const product = found && view(found);
  if (!product) throw new CatalogNotFoundError();
  const [stocked] = await withStock([product], stock);
  return stocked as StockedProduct;
}

export async function readStockedSku(
  productId: number,
  skuId: number,
  scope: ReadScope,
): Promise<StockedSku> {
  const product = await readStockedProduct(productId, scope);
  const sku = product.skus.find((candidate) => candidate.skuId === skuId);
  if (!sku) throw new CatalogNotFoundError();
  return sku;
}
