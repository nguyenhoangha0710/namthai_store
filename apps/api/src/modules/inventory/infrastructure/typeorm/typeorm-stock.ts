import type { EntityManager } from 'typeorm';
import { driverError } from '../../../../database/storage-failure';
import { type Stock, StockInUseError } from '../../application/ports/stock';
import { availableOf, type Balance } from '../../domain/balance';

type BalanceRow = {
  readonly sku_id: string;
  readonly on_hand: number;
  readonly reserved: number;
};

const FOREIGN_KEY_VIOLATION = '23503';

export class TypeOrmStock implements Stock {
  constructor(private readonly manager: EntityManager) {}

  async available(skuIds: readonly number[]): Promise<ReadonlyMap<number, number>> {
    const balances = await this.balances(skuIds);
    return new Map([...balances].map(([skuId, balance]) => [skuId, availableOf(balance)]));
  }

  async balances(skuIds: readonly number[]): Promise<ReadonlyMap<number, Balance>> {
    const rows = await this.manager.query<BalanceRow[]>(
      'SELECT sku_id, on_hand, reserved FROM inventory WHERE sku_id = ANY ($1::bigint[])',
      [skuIds],
    );
    return new Map(
      rows.map(({ sku_id, on_hand, reserved }) => [Number(sku_id), { onHand: on_hand, reserved }]),
    );
  }

  async open(skuId: number): Promise<void> {
    await this.manager.query('INSERT INTO inventory (sku_id) VALUES ($1)', [skuId]);
  }

  async close(skuIds: readonly number[]): Promise<void> {
    try {
      await this.manager.query('DELETE FROM inventory WHERE sku_id = ANY ($1::bigint[])', [skuIds]);
    } catch (error) {
      // Stock events point at the balance and must outlive this request (AT-53).
      if (driverError(error).code === FOREIGN_KEY_VIOLATION) throw new StockInUseError();
      throw error;
    }
  }
}
