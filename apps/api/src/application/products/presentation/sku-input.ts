import {
  ifSent,
  readBody,
  readChanges,
  readChoice,
  readNullableText,
  readNumber,
  readText,
} from '../../../http/request-fields';
import { SALE_STATUSES } from '../../../modules/catalog/domain/sale-status';
import {
  type NewSku,
  type SkuChanges,
  skuCode,
  skuOption,
  skuPrice,
} from '../../../modules/catalog/domain/sku';

const FIELDS = ['code', 'color', 'size', 'priceVnd', 'status'];

export function parseNewSku(body: unknown): NewSku {
  const fields = readBody(body, FIELDS);
  return {
    code: code(fields.code),
    color: color(fields.color ?? null),
    size: size(fields.size ?? null),
    priceVnd: priceVnd(fields.priceVnd),
    status: 'DRAFT',
    ...ifSent(fields, 'status', status),
  };
}

export function parseSkuChanges(body: unknown): SkuChanges {
  const fields = readChanges(body, FIELDS);
  return {
    ...ifSent(fields, 'code', code),
    ...ifSent(fields, 'color', color),
    ...ifSent(fields, 'size', size),
    ...ifSent(fields, 'priceVnd', priceVnd),
    ...ifSent(fields, 'status', status),
  };
}

const code = (value: unknown) => skuCode(readText(value, 'code'));
const color = (value: unknown) => skuOption(readNullableText(value, 'color'), 'color');
const size = (value: unknown) => skuOption(readNullableText(value, 'size'), 'size');
const priceVnd = (value: unknown) => skuPrice(readNumber(value, 'priceVnd'));
const status = (value: unknown) => readChoice(value, SALE_STATUSES, 'status');
