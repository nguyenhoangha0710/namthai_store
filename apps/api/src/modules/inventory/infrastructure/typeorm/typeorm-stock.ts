import type { EntityManager } from 'typeorm';
import { driverError } from '../../../../database/storage-failure';
import { type Stock, StockInUseError } from '../../application/ports/stock';

const FOREIGN_KEY_VIOLATION = '23503';

export class TypeOrmStock implements Stock {
  constructor(private readonly manager: EntityManager) {}

  async available(skuIds: readonly number[]): Promise<ReadonlyMap<number, number>> {
    const rows = await this.manager.query<{ sku_id: string; available: number }[]>(
      `SELECT sku_id, on_hand - reserved AS available
       FROM inventory WHERE sku_id = ANY ($1::bigint[])`,
      [skuIds],
    );
    return new Map(rows.map(({ sku_id, available }) => [Number(sku_id), available]));
  }

  async open(skuId: number): Promise<void> {
    await this.manager.query('INSERT INTO inventory (sku_id) VALUES ($1)', [skuId]);
  }

  async close(skuIds: readonly number[]): Promise<void> {
    try {
      await this.manager.query('DELETE FROM inventory WHERE sku_id = ANY ($1::bigint[])', [skuIds]);
    } catch (error) {
      // Stock movements will point at the balance and must outlive this request (UC-07).
      if (driverError(error).code === FOREIGN_KEY_VIOLATION) throw new StockInUseError();
      throw error;
    }
  }
}
