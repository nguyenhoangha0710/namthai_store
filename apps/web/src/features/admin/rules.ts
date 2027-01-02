import type { AdminProduct, AdminSku, TicketLine } from '../../shared/api/schema';

export type SaleStatus = AdminProduct['status'];

export const SALE_LABEL: Record<SaleStatus, string> = {
  DRAFT: 'Nháp',
  ACTIVE: 'Đang bán',
  STOPPED: 'Ngừng bán',
};

/** Statuses the server would accept next, so the form does not offer the others (CAT-Q9, Q10). */
export function nextSkuStatuses(
  current: SaleStatus | undefined,
  productStatus: SaleStatus,
): SaleStatus[] {
  if (current === undefined || current === 'DRAFT') return ['DRAFT', 'ACTIVE'];
  return productStatus === 'DRAFT' ? ['DRAFT', 'ACTIVE', 'STOPPED'] : ['ACTIVE', 'STOPPED'];
}

/** Customers may have this color and size in a cart, so the server keeps them (CAT-Q18). */
export const isVariantFixed = (
  current: SaleStatus | undefined,
  productStatus: SaleStatus,
): boolean => current !== undefined && current !== 'DRAFT' && productStatus !== 'DRAFT';

/** "2 G41 và 1 K" */
export function listUnits(lines: readonly Pick<TicketLine, 'quantity' | 'code'>[]): string {
  const units = lines.map(({ quantity, code }) => `${quantity} ${code}`);
  const last = units.pop() ?? '';
  return units.length === 0 ? last : `${units.join(', ')} và ${last}`;
}

export const totalAvailable = (skus: readonly Pick<AdminSku, 'available'>[]): number =>
  skus.reduce((sum, sku) => sum + sku.available, 0);

/** Reads a whole number from 1. The field may hold "1.000", the way numbers are shown here. */
export function readQuantity(text: string, max: number): number | undefined {
  const digits = text.trim().replace(/\./g, '');
  if (!/^\d+$/.test(digits)) return undefined;
  const value = Number(digits);
  return value >= 1 && value <= max ? value : undefined;
}
