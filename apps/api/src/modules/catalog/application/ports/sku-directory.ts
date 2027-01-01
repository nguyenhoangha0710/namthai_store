import type { Page } from '../../../../shared/page';

/** What tells one SKU from another, whatever its sale status. */
export type SkuLabel = {
  readonly skuId: number;
  readonly code: string;
  readonly productName: string;
  readonly color: string | null;
  readonly size: string | null;
};

/** A SKU must match every part that is given. */
export type SkuFilter = { readonly codePart?: string; readonly nameKey?: string };

export type SkuPage = { readonly skus: readonly SkuLabel[]; readonly total: number };

export interface SkuDirectory {
  find(skuId: number): Promise<SkuLabel | null>;

  /** Oldest first. Looks at current codes only. */
  findPage(filter: SkuFilter, page: Page): Promise<SkuPage>;
}
