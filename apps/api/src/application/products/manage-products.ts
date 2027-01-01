import type { ProductChanges, ProductDetails } from '../../modules/catalog/domain/product';
import type { UnitOfWork } from './ports/unit-of-work';
import { readStockedProduct, type StockedProduct } from './stocked-product';

export class ManageProducts {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  create(details: ProductDetails): Promise<StockedProduct> {
    return this.unitOfWork.write(async (scope) =>
      readStockedProduct(await scope.catalog.createProduct(details), scope),
    );
  }

  update(productId: number, changes: ProductChanges): Promise<StockedProduct> {
    return this.unitOfWork.write(async (scope) => {
      await scope.catalog.updateProduct(productId, changes);
      return readStockedProduct(productId, scope);
    });
  }

  // Stock points at the SKUs, so it goes before them.
  delete(productId: number): Promise<void> {
    return this.unitOfWork.write(async ({ catalog, stock }) => {
      await stock.close(await catalog.prepareProductRemoval(productId));
      await catalog.removeProduct(productId);
    });
  }
}
