import type { EntityManager } from 'typeorm';
import type { Page } from '../../../../shared/page';
import type {
  AdminFilter,
  ProductPage,
  ProductReader,
  PublicFilter,
} from '../../application/ports/product-reader';
import type { Product, ProductImage, Sku } from '../../domain/product';
import type { SaleStatus } from '../../domain/sale-status';
import { Conditions } from './conditions';

type ProductRow = {
  readonly id: string;
  readonly category_id: string;
  readonly name: string;
  readonly description: string | null;
  readonly status: SaleStatus;
};
type SkuRow = {
  readonly id: string;
  readonly product_id: string;
  readonly code: string;
  readonly color: string | null;
  readonly size_label: string | null;
  readonly price_vnd: number;
  readonly status: SaleStatus;
};
type ImageRow = {
  readonly product_id: string;
  readonly sku_id: string | null;
  readonly image_ref: string;
};
type SportRow = { readonly product_id: string; readonly sport_id: string };

// Plain SQL keeps the number of queries fixed, however many products a page has (ADR-007).
export class TypeOrmProductReader implements ProductReader {
  constructor(private readonly manager: EntityManager) {}

  async find(productId: number): Promise<Product | null> {
    const [product] = await this.load([String(productId)]);
    return product ?? null;
  }

  findPublicPage(filter: PublicFilter, page: Page): Promise<ProductPage> {
    const where = new Conditions();
    where.add("p.status = 'ACTIVE'");
    // One EXISTS, so the price belongs to a SKU that is on sale.
    const price =
      filter.maxPrice === undefined ? '' : `AND s.price_vnd <= ${where.value(filter.maxPrice)}`;
    where.add(`EXISTS (
      SELECT FROM skus s WHERE s.product_id = p.id AND s.status = 'ACTIVE' ${price})`);
    where.addContains('p.name_key', filter.nameKey);
    if (filter.sportId !== undefined) {
      where.add(`EXISTS (
        SELECT FROM product_sports ps
        WHERE ps.product_id = p.id AND ps.sport_id = ${where.value(filter.sportId)})`);
    }
    addCategory(where, filter.categoryId);
    return this.findPage(where, 'ASC', page);
  }

  findAdminPage(filter: AdminFilter, page: Page): Promise<ProductPage> {
    const where = new Conditions();
    where.addContains('p.name_key', filter.nameKey);
    addCategory(where, filter.categoryId);
    if (filter.status !== undefined) where.add(`p.status = ${where.value(filter.status, 'text')}`);
    return this.findPage(where, 'DESC', page);
  }

  // Takes the page from products alone, so SKUs and images cannot multiply its rows.
  private async findPage(
    where: Conditions,
    order: 'ASC' | 'DESC',
    { page, limit }: Page,
  ): Promise<ProductPage> {
    const [count] = await this.manager.query<{ total: string }[]>(
      `SELECT count(*) AS total FROM products p ${where.sql}`,
      where.values,
    );
    const ids = await this.manager.query<{ id: string }[]>(
      `SELECT p.id FROM products p ${where.sql} ORDER BY p.id ${order}
       LIMIT ${where.value(limit)} OFFSET ${where.value((page - 1) * limit)}`,
      where.values,
    );
    const products = await this.load(ids.map(({ id }) => id));
    return { products, total: Number(count?.total) };
  }

  private async load(ids: string[]): Promise<Product[]> {
    const products = await this.manager.query<ProductRow[]>(
      `SELECT p.id, p.category_id, p.name, p.description, p.status
       FROM products p JOIN unnest($1::bigint[]) WITH ORDINALITY AS wanted (id, place) USING (id)
       ORDER BY wanted.place`,
      [ids],
    );
    if (products.length === 0) return [];
    const skus = await this.manager.query<SkuRow[]>(
      `SELECT s.id, s.product_id, c.code, s.color, s.size_label, s.price_vnd, s.status
       FROM skus s JOIN sku_codes c ON c.sku_id = s.id AND c.valid_to IS NULL
       WHERE s.product_id = ANY ($1::bigint[]) ORDER BY s.id`,
      [ids],
    );
    const images = await this.manager.query<ImageRow[]>(
      `SELECT product_id, sku_id, image_ref FROM product_images
       WHERE product_id = ANY ($1::bigint[]) ORDER BY product_id, position`,
      [ids],
    );
    const sports = await this.manager.query<SportRow[]>(
      `SELECT product_id, sport_id FROM product_sports
       WHERE product_id = ANY ($1::bigint[]) ORDER BY sport_id`,
      [ids],
    );
    const skusOf = groupByProduct(skus);
    const imagesOf = groupByProduct(images);
    const sportsOf = groupByProduct(sports);
    return products.map(({ id, name, description, category_id, status }) => ({
      productId: Number(id),
      name,
      description,
      categoryId: Number(category_id),
      sportIds: (sportsOf.get(id) ?? []).map(({ sport_id }) => Number(sport_id)),
      images: (imagesOf.get(id) ?? []).map(toImage),
      status,
      skus: (skusOf.get(id) ?? []).map(toSku),
    }));
  }
}

/** Products of the category itself and of every category below it. */
function addCategory(where: Conditions, categoryId: number | undefined): void {
  if (categoryId === undefined) return;
  where.add(`p.category_id IN (
    WITH RECURSIVE branch AS (
      SELECT id FROM categories WHERE id = ${where.value(categoryId)}
      UNION
      SELECT child.id FROM categories child JOIN branch ON child.parent_id = branch.id
    )
    SELECT id FROM branch)`);
}

function groupByProduct<Row extends { readonly product_id: string }>(
  rows: readonly Row[],
): ReadonlyMap<string, readonly Row[]> {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const group = groups.get(row.product_id);
    if (group) group.push(row);
    else groups.set(row.product_id, [row]);
  }
  return groups;
}

function toSku(row: SkuRow): Sku {
  return {
    skuId: Number(row.id),
    code: row.code,
    color: row.color,
    size: row.size_label,
    priceVnd: row.price_vnd,
    status: row.status,
  };
}

function toImage({ image_ref, sku_id }: ImageRow): ProductImage {
  return { imageRef: image_ref, skuId: sku_id === null ? null : Number(sku_id) };
}
