import type { Page } from '../../../../shared/page';
import type { Product } from '../../domain/product';
import type { SaleStatus } from '../../domain/sale-status';

export type PublicFilter = {
  readonly nameKey?: string;
  readonly sportId?: number;
  /** Also matches every category below this one. */
  readonly categoryId?: number;
  readonly maxPrice?: number;
};

export type AdminFilter = {
  readonly nameKey?: string;
  readonly categoryId?: number;
  readonly status?: SaleStatus;
};

export type ProductPage = { readonly products: readonly Product[]; readonly total: number };

export interface ProductReader {
  find(productId: number): Promise<Product | null>;

  /** Products with something on sale, oldest first. Each one still carries all of its SKUs. */
  findPublicPage(filter: PublicFilter, page: Page): Promise<ProductPage>;

  /** Every product, newest first. */
  findAdminPage(filter: AdminFilter, page: Page): Promise<ProductPage>;
}
