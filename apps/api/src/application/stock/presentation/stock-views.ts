import { availableOf } from '../../../modules/inventory/domain/balance';
import type { StockAdjustment } from '../adjust-stock';
import type { SkuBalance, StockPage } from '../view-stock';

// These name every field of the contract, so a new internal field cannot leak.
export function toBalance(sku: SkuBalance) {
  const { skuId, code, productName, color, size, onHand, reserved } = sku;
  return { skuId, code, productName, color, size, onHand, reserved, available: availableOf(sku) };
}

export function toBalancePage({ items, page, limit, total }: StockPage) {
  return { items: items.map(toBalance), page, limit, total };
}

export function toAdjustment(adjustment: StockAdjustment) {
  const { eventId, occurredAt, delta, reason, balance } = adjustment;
  return {
    eventId,
    occurredAt: occurredAt.toISOString(),
    delta,
    reason,
    balance: toBalance(balance),
  };
}
