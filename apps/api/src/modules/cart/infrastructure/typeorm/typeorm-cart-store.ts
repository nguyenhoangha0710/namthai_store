import type { EntityManager } from 'typeorm';
import type { CartStore } from '../../application/ports/cart-store';
import type { CartLine } from '../../domain/cart-line';

export class TypeOrmCartStore implements CartStore {
  constructor(private readonly manager: EntityManager) {}

  async lines(customerId: number): Promise<readonly CartLine[]> {
    const rows = await this.manager.query<{ sku_id: string; qty: number }[]>(
      `SELECT sku_id, qty FROM cart_items WHERE customer_id = $1 ORDER BY added_at, sku_id`,
      [customerId],
    );
    return rows.map(({ sku_id, qty }) => ({ skuId: Number(sku_id), quantity: qty }));
  }

  async openLocked(customerId: number): Promise<void> {
    await this.manager.query('INSERT INTO carts (customer_id) VALUES ($1) ON CONFLICT DO NOTHING', [
      customerId,
    ]);
    await this.lock(customerId);
  }

  async lock(customerId: number): Promise<void> {
    await this.manager.query('SELECT FROM carts WHERE customer_id = $1 FOR UPDATE', [customerId]);
  }

  async quantityOf(customerId: number, skuId: number): Promise<number> {
    const [row] = await this.manager.query<{ qty: number }[]>(
      'SELECT qty FROM cart_items WHERE customer_id = $1 AND sku_id = $2',
      [customerId, skuId],
    );
    return row?.qty ?? 0;
  }

  async save(customerId: number, { skuId, quantity }: CartLine): Promise<void> {
    await this.manager.query(
      `INSERT INTO cart_items (customer_id, sku_id, qty, added_at)
       VALUES ($1, $2, $3, clock_timestamp())
       ON CONFLICT (customer_id, sku_id) DO UPDATE SET qty = EXCLUDED.qty`,
      [customerId, skuId, quantity],
    );
  }

  async remove(customerId: number, skuId: number): Promise<boolean> {
    const [rows] = await this.manager.query<[unknown[], number]>(
      'DELETE FROM cart_items WHERE customer_id = $1 AND sku_id = $2 RETURNING sku_id',
      [customerId, skuId],
    );
    return rows.length > 0;
  }

  async subtract(customerId: number, lines: readonly CartLine[]): Promise<void> {
    const values = [
      customerId,
      lines.map(({ skuId }) => skuId),
      lines.map(({ quantity }) => quantity),
    ];
    const bought = 'unnest($2::bigint[], $3::integer[]) AS bought (sku_id, qty)';
    await this.manager.query(
      `DELETE FROM cart_items i USING ${bought}
       WHERE i.customer_id = $1 AND i.sku_id = bought.sku_id AND i.qty <= bought.qty`,
      values,
    );
    await this.manager.query(
      `UPDATE cart_items i SET qty = i.qty - bought.qty FROM ${bought}
       WHERE i.customer_id = $1 AND i.sku_id = bought.sku_id AND i.qty > bought.qty`,
      values,
    );
  }
}
