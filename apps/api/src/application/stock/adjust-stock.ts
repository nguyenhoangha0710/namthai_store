import type { CompletedAdjustment } from '../../modules/inventory/application/adjust-inventory';
import type { Adjustment } from '../../modules/inventory/domain/balance';
import type { UnitOfWork } from './ports/unit-of-work';
import { findLabel, type SkuBalance } from './view-stock';

export type StockAdjustment = Omit<CompletedAdjustment, 'balance'> & {
  readonly balance: SkuBalance;
};

// Every accepted call is a movement of its own. Nothing here recognises a repeated one.
export class AdjustStock {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  execute(skuId: number, adjustment: Adjustment, actorId: number): Promise<StockAdjustment> {
    return this.unitOfWork.write(async ({ inventory, skus }) => {
      const completed = await inventory.execute(skuId, adjustment, actorId);
      const label = await findLabel(skuId, skus);
      return { ...completed, balance: { ...label, ...completed.balance } };
    });
  }
}
