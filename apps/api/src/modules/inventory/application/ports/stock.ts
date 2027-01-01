import type { Balance } from '../../domain/balance';

export interface StockReader {
  /** On hand minus reserved, for each of these SKUs. */
  available(skuIds: readonly number[]): Promise<ReadonlyMap<number, number>>;

  balances(skuIds: readonly number[]): Promise<ReadonlyMap<number, Balance>>;
}

/** Writes inside one transaction that the caller opened. */
export interface Stock extends StockReader {
  /** A new SKU starts with nothing on hand and nothing reserved (BR-026). */
  open(skuId: number): Promise<void>;

  /** Forgets SKUs that are being deleted. Throws StockInUseError when they had movements. */
  close(skuIds: readonly number[]): Promise<void>;
}

export class StockInUseError extends Error {}
