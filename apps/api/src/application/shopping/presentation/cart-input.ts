import { readBody, readId, readNumber } from '../../../http/request-fields';
import { type CartLine, lineQuantity } from '../../../modules/cart/domain/cart-line';

export function parseNewLine(body: unknown): CartLine {
  const { skuId, quantityToAdd } = readBody(body, ['skuId', 'quantityToAdd']);
  return {
    skuId: readId(skuId, 'skuId'),
    quantity: readQuantity(quantityToAdd, 'quantityToAdd'),
  };
}

export function parseQuantity(body: unknown): number {
  return readQuantity(readBody(body, ['quantity']).quantity, 'quantity');
}

function readQuantity(value: unknown, field: string): number {
  return lineQuantity(readNumber(value, field), field);
}
