import type { EntityManager } from 'typeorm';
import { driverError } from '../../../../database/storage-failure';
import { InvalidFieldError, toSearchKey } from '../../../../shared/text';
import {
  CatalogReferencedError,
  type LockedProduct,
  type ProductStore,
  SkuCodeTakenError,
  VariantExistsError,
} from '../../application/ports/product-store';
import type { ProductChanges, ProductDetails, ProductImage } from '../../domain/product';
import { type NewSku, type SkuChanges, toOptionKey } from '../../domain/sku';
import { TypeOrmProductReader } from './typeorm-product-reader';

const FOREIGN_KEY_VIOLATION = '23503';

// The names come from the migration. A violation of any other rule is a storage failure.
const VIOLATIONS: Readonly<Record<string, () => Error>> = {
  products_category_fk: () => new InvalidFieldError('categoryId'),
  product_sports_sport_fk: () => new InvalidFieldError('sportIds'),
  product_images_sku_fk: () => new InvalidFieldError('images'),
  sku_codes_pkey: () => new SkuCodeTakenError(),
  skus_variant_unique: () => new VariantExistsError(),
};

export class TypeOrmProductStore implements ProductStore {
  constructor(private readonly manager: EntityManager) {}

  async lock(productId: number): Promise<LockedProduct | null> {
    // Read only after the lock is granted, to see what the previous writer committed.
    await this.query('SELECT id FROM products WHERE id = $1 FOR UPDATE', [productId]);
    return new TypeOrmProductReader(this.manager).find(productId);
  }

  async productIdOfSku(skuId: number): Promise<number | null> {
    const [row] = await this.query<{ product_id: string }>(
      'SELECT product_id FROM skus WHERE id = $1',
      [skuId],
    );
    return row ? Number(row.product_id) : null;
  }

  async insertProduct(details: ProductDetails): Promise<number> {
    const { name, description, categoryId, sportIds, images } = details;
    const [row] = await this.query<{ id: string }>(
      `INSERT INTO products (category_id, name, name_key, description, status)
       VALUES ($1, $2, $3, $4, 'DRAFT') RETURNING id`,
      [categoryId, name, toSearchKey(name), description],
    );
    const productId = Number(row?.id);
    await this.insertSports(productId, sportIds);
    await this.insertImages(productId, images);
    return productId;
  }

  async updateProduct(productId: number, changes: ProductChanges): Promise<void> {
    const { name, description, categoryId, status, sportIds, images } = changes;
    await this.update('products', productId, {
      name,
      name_key: name === undefined ? undefined : toSearchKey(name),
      description,
      category_id: categoryId,
      status,
    });
    if (sportIds) {
      await this.query('DELETE FROM product_sports WHERE product_id = $1', [productId]);
      await this.insertSports(productId, sportIds);
    }
    if (images) {
      await this.query('DELETE FROM product_images WHERE product_id = $1', [productId]);
      await this.insertImages(productId, images);
    }
  }

  async deleteProduct(productId: number): Promise<void> {
    await this.query('DELETE FROM product_images WHERE product_id = $1', [productId]);
    await this.query('DELETE FROM product_sports WHERE product_id = $1', [productId]);
    const skus = await this.query<{ id: string }>('SELECT id FROM skus WHERE product_id = $1', [
      productId,
    ]);
    await this.deleteSkus(skus.map(({ id }) => Number(id)));
    await this.deleteUnreferenced('products', [productId]);
  }

  async isCodeUsed(code: string): Promise<boolean> {
    const rows = await this.query('SELECT FROM sku_codes WHERE code = $1', [code]);
    return rows.length > 0;
  }

  async insertSku(productId: number, sku: NewSku): Promise<number> {
    const { code, color, size, priceVnd, status } = sku;
    const [row] = await this.query<{ id: string }>(
      `INSERT INTO skus (product_id, color, color_key, size_label, size_key, price_vnd, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [productId, color, toOptionKey(color), size, toOptionKey(size), priceVnd, status],
    );
    const skuId = Number(row?.id);
    await this.query(
      'INSERT INTO sku_codes (code, sku_id, valid_from) VALUES ($1, $2, clock_timestamp())',
      [code, skuId],
    );
    return skuId;
  }

  async updateSku(skuId: number, changes: SkuChanges): Promise<void> {
    const { code, color, size, priceVnd, status } = changes;
    await this.update('skus', skuId, {
      color,
      color_key: color === undefined ? undefined : toOptionKey(color),
      size_label: size,
      size_key: size === undefined ? undefined : toOptionKey(size),
      price_vnd: priceVnd,
      status,
    });
    if (code === undefined) return;
    const closedAt = await this.closeCodes([skuId]);
    await this.query('INSERT INTO sku_codes (code, sku_id, valid_from) VALUES ($1, $2, $3)', [
      code,
      skuId,
      closedAt,
    ]);
  }

  async deleteSku(skuId: number): Promise<void> {
    await this.query('DELETE FROM product_images WHERE sku_id = $1', [skuId]);
    await this.deleteSkus([skuId]);
  }

  private async insertSports(productId: number, sportIds: readonly number[]): Promise<void> {
    await this.query(
      'INSERT INTO product_sports (product_id, sport_id) SELECT $1, unnest($2::bigint[])',
      [productId, sportIds],
    );
  }

  private async insertImages(productId: number, images: readonly ProductImage[]): Promise<void> {
    await this.query(
      `INSERT INTO product_images (product_id, sku_id, image_ref, position)
       SELECT $1, image.sku_id, image.ref, image.position
       FROM unnest($2::bigint[], $3::text[]) WITH ORDINALITY AS image (sku_id, ref, position)`,
      [productId, images.map(({ skuId }) => skuId), images.map(({ imageRef }) => imageRef)],
    );
  }

  // Codes stay in the history without an owner, so nobody can use them again (BR-027).
  private async deleteSkus(skuIds: readonly number[]): Promise<void> {
    await this.closeCodes(skuIds);
    await this.deleteUnreferenced('skus', skuIds);
  }

  // Returns the time as text, because a JavaScript Date would lose its microseconds.
  private async closeCodes(skuIds: readonly number[]): Promise<string | undefined> {
    const [row] = await this.query<{ valid_to: string }>(
      `WITH closed AS (
         UPDATE sku_codes SET valid_to = clock_timestamp()
         WHERE sku_id = ANY ($1::bigint[]) AND valid_to IS NULL RETURNING valid_to
       )
       SELECT valid_to::text FROM closed`,
      [skuIds],
    );
    return row?.valid_to;
  }

  // Stock movements, carts and tickets point here with foreign keys that refuse the delete.
  private async deleteUnreferenced(
    table: 'products' | 'skus',
    ids: readonly number[],
  ): Promise<void> {
    try {
      await this.manager.query(`DELETE FROM ${table} WHERE id = ANY ($1::bigint[])`, [ids]);
    } catch (error) {
      if (driverError(error).code === FOREIGN_KEY_VIOLATION) throw new CatalogReferencedError();
      throw error;
    }
  }

  // Column names are fixed by the callers above. Only the values come from a request.
  private async update(
    table: 'products' | 'skus',
    id: number,
    columns: Readonly<Record<string, unknown>>,
  ): Promise<void> {
    const changed = Object.entries(columns).filter(([, value]) => value !== undefined);
    if (changed.length === 0) return;
    const assignments = changed.map(([column], index) => `${column} = $${index + 2}`);
    await this.query(`UPDATE ${table} SET ${assignments.join(', ')} WHERE id = $1`, [
      id,
      ...changed.map(([, value]) => value),
    ]);
  }

  private async query<Row>(sql: string, values: unknown[]): Promise<Row[]> {
    try {
      return await this.manager.query<Row[]>(sql, values);
    } catch (error) {
      throw VIOLATIONS[driverError(error).constraint ?? '']?.() ?? error;
    }
  }
}
