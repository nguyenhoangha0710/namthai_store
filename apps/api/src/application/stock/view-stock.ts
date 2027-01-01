import type {
  SkuDirectory,
  SkuFilter,
  SkuLabel,
} from '../../modules/catalog/application/ports/sku-directory';
import { StockNotFoundError } from '../../modules/inventory/application/adjust-inventory';
import type { StockReader } from '../../modules/inventory/application/ports/stock';
import { type Balance, EMPTY_BALANCE } from '../../modules/inventory/domain/balance';
import type { Page } from '../../shared/page';
import type { UnitOfWork } from './ports/unit-of-work';

export type SkuBalance = SkuLabel & Balance;

export type StockPage = Page & { readonly items: readonly SkuBalance[]; readonly total: number };

// Catalog knows what a SKU is called, Inventory how many there are. Drafts are included.
export class ViewStock {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  get(skuId: number): Promise<SkuBalance> {
    return this.unitOfWork.read(async ({ skus, stock }) => {
      const [balance] = await withBalance([await findLabel(skuId, skus)], stock);
      return balance as SkuBalance;
    });
  }

  list(filter: SkuFilter, page: Page): Promise<StockPage> {
    return this.unitOfWork.read(async ({ skus, stock }) => {
      const found = await skus.findPage(filter, page);
      return { ...page, items: await withBalance(found.skus, stock), total: found.total };
    });
  }
}

export async function findLabel(skuId: number, skus: SkuDirectory): Promise<SkuLabel> {
  const label = await skus.find(skuId);
  if (!label) throw new StockNotFoundError();
  return label;
}

// Asks Inventory once for the whole list, so the page size does not change the query count.
async function withBalance(labels: readonly SkuLabel[], stock: StockReader): Promise<SkuBalance[]> {
  const balances = await stock.balances(labels.map(({ skuId }) => skuId));
  return labels.map((label) => ({ ...label, ...(balances.get(label.skuId) ?? EMPTY_BALANCE) }));
}
