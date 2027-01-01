import { readCodePart, readSearchKey } from '../../../http/query-fields';
import { type Fields, ifSent, readBody, readNumber, readText } from '../../../http/request-fields';
import type { SkuFilter } from '../../../modules/catalog/application/ports/sku-directory';
import { type Adjustment, adjustment } from '../../../modules/inventory/domain/balance';

export function parseSkuFilter(query: Fields): SkuFilter {
  const { code } = ifSent(query, 'code', (value) => readCodePart(value, 'code'));
  const { q } = ifSent(query, 'q', (value) => readSearchKey(value, 'q'));
  return {
    ...(code !== undefined && { codePart: code }),
    ...(q !== undefined && { nameKey: q }),
  };
}

export function parseAdjustment(body: unknown): Adjustment {
  const { delta, reason } = readBody(body, ['delta', 'reason']);
  return adjustment(readNumber(delta, 'delta'), readText(reason, 'reason'));
}
