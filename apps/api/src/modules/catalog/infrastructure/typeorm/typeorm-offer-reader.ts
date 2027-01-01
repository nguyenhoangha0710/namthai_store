import type { EntityManager } from 'typeorm';
import type { OfferKeeper, SkuOffer } from '../../application/ports/offer-reader';

type OfferRow = {
  readonly id: string;
  readonly product_id: string;
  readonly code: string;
  readonly name: string;
  readonly color: string | null;
  readonly size_label: string | null;
  readonly price_vnd: number;
  readonly sellable: boolean;
  readonly image_ref: string | null;
};

export class TypeOrmOfferReader implements OfferKeeper {
  constructor(private readonly manager: EntityManager) {}

  async findOffers(skuIds: readonly number[]): Promise<ReadonlyMap<number, SkuOffer>> {
    const rows = await this.manager.query<OfferRow[]>(
      `SELECT s.id, s.product_id, c.code, p.name, s.color, s.size_label, s.price_vnd,
         p.status = 'ACTIVE' AND s.status = 'ACTIVE' AS sellable,
         (SELECT i.image_ref FROM product_images i
          WHERE i.product_id = p.id AND (i.sku_id = s.id OR i.sku_id IS NULL)
          ORDER BY i.sku_id IS NULL, i.position LIMIT 1) AS image_ref
       FROM skus s
         JOIN products p ON p.id = s.product_id
         JOIN sku_codes c ON c.sku_id = s.id AND c.valid_to IS NULL
       WHERE s.id = ANY ($1::bigint[])`,
      [skuIds],
    );
    return new Map(rows.map((row) => [Number(row.id), toOffer(row)]));
  }

  // Every change of a SKU locks its product first, so sharing the products is enough.
  // Orders can share, and only an admin has to wait.
  async lockOffers(skuIds: readonly number[]): Promise<ReadonlyMap<number, SkuOffer>> {
    await this.manager.query(
      `SELECT FROM products
       WHERE id IN (SELECT product_id FROM skus WHERE id = ANY ($1::bigint[]))
       ORDER BY id FOR SHARE`,
      [skuIds],
    );
    return this.findOffers(skuIds);
  }
}

function toOffer(row: OfferRow): SkuOffer {
  return {
    skuId: Number(row.id),
    productId: Number(row.product_id),
    code: row.code,
    name: row.name,
    color: row.color,
    size: row.size_label,
    priceVnd: row.price_vnd,
    sellable: row.sellable,
    imageRef: row.image_ref,
  };
}
