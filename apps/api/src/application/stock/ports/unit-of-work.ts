import type { SkuDirectory } from '../../../modules/catalog/application/ports/sku-directory';
import type { AdjustInventory } from '../../../modules/inventory/application/adjust-inventory';
import type { StockReader } from '../../../modules/inventory/application/ports/stock';

export type ReadScope = { readonly skus: SkuDirectory; readonly stock: StockReader };

export type WriteScope = ReadScope & { readonly inventory: AdjustInventory };

/** Both methods throw ServiceUnavailableError when storage fails. Other errors pass through. */
export interface UnitOfWork {
  /** Every query inside sees the same moment. */
  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T>;

  /** Commits the balance and its event together, or nothing when work throws. */
  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T>;
}
