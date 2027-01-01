import type {
  AdminFilter,
  ProductPage,
  PublicFilter,
} from '../../modules/catalog/application/ports/product-reader';
import { publicProduct } from '../../modules/catalog/domain/product';
import type { Page } from '../../shared/page';
import type { ReadScope, UnitOfWork } from './ports/unit-of-work';
import {
  readStockedProduct,
  type StockedPage,
  type StockedProduct,
  withStock,
} from './stocked-product';

// What customers see. Products and SKUs that are not on sale look as if they did not exist.
export class BrowseShop {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  get(productId: number): Promise<StockedProduct> {
    return this.unitOfWork.read((scope) => readStockedProduct(productId, scope, publicProduct));
  }

  list(filter: PublicFilter, page: Page): Promise<StockedPage> {
    return this.unitOfWork.read(async (scope) => {
      const { products, total } = await scope.products.findPublicPage(filter, page);
      const visible = products.map(publicProduct).filter((product) => product !== null);
      return toPage({ products: visible, total }, page, scope);
    });
  }
}

// What admins see, drafts and stopped products included.
export class BrowseCatalog {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  get(productId: number): Promise<StockedProduct> {
    return this.unitOfWork.read((scope) => readStockedProduct(productId, scope));
  }

  list(filter: AdminFilter, page: Page): Promise<StockedPage> {
    return this.unitOfWork.read(async (scope) =>
      toPage(await scope.products.findAdminPage(filter, page), page, scope),
    );
  }
}

async function toPage(
  { products, total }: ProductPage,
  { page, limit }: Page,
  { stock }: ReadScope,
): Promise<StockedPage> {
  return { items: await withStock(products, stock), page, limit, total };
}
