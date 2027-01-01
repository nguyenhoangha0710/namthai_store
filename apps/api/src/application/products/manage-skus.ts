import type { NewSku, SkuChanges } from '../../modules/catalog/domain/sku';
import type { UnitOfWork } from './ports/unit-of-work';
import { readStockedSku, type StockedSku } from './stocked-product';

export type ManagedSku = StockedSku & { readonly productId: number };

export class ManageSkus {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  // The code counts as used only if the empty balance was stored as well (ADR-002, 2B).
  create(productId: number, sku: NewSku): Promise<ManagedSku> {
    return this.unitOfWork.write(async (scope) => {
      const skuId = await scope.catalog.addSku(productId, sku);
      await scope.stock.open(skuId);
      return { ...(await readStockedSku(productId, skuId, scope)), productId };
    });
  }

  update(skuId: number, changes: SkuChanges): Promise<ManagedSku> {
    return this.unitOfWork.write(async (scope) => {
      const productId = await scope.catalog.updateSku(skuId, changes);
      return { ...(await readStockedSku(productId, skuId, scope)), productId };
    });
  }

  delete(skuId: number): Promise<void> {
    return this.unitOfWork.write(async ({ catalog, stock }) => {
      await catalog.prepareSkuRemoval(skuId);
      await stock.close([skuId]);
      await catalog.removeSku(skuId);
    });
  }
}
