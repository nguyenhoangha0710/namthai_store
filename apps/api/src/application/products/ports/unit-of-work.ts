import type { PictureStore } from '../../../modules/catalog/application/ports/picture-store';
import type { ProductReader } from '../../../modules/catalog/application/ports/product-reader';
import type { ProductEditor } from '../../../modules/catalog/application/product-editor';
import type { Stock, StockReader } from '../../../modules/inventory/application/ports/stock';

export type ReadScope = {
  readonly products: ProductReader;
  readonly pictures: PictureStore;
  readonly stock: StockReader;
};

export type WriteScope = ReadScope & { readonly catalog: ProductEditor; readonly stock: Stock };

/** Both methods throw ServiceUnavailableError when storage fails. Other errors pass through. */
export interface UnitOfWork {
  /** Every query inside sees the same moment. */
  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T>;

  /** Commits what Catalog and Inventory wrote together, or nothing when work throws. */
  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T>;
}
