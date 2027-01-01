import type {
  AdminFilter,
  Page,
  PublicFilter,
} from '../../../modules/catalog/application/ports/product-reader';
import { SALE_STATUSES } from '../../../modules/catalog/domain/sale-status';
import { InvalidFieldError, toSearchKey } from '../../../modules/catalog/domain/text';
import { type Fields, ifSent, readChoice, readText } from './request-fields';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Parameters the contract does not know are ignored, because ad links add their own (CAT-Q12).
export function parsePublicFilter(query: Fields): PublicFilter {
  return {
    ...parseName(query),
    ...ifSent(query, 'sportId', (value) => wholeNumber(value, 'sportId', 1)),
    ...ifSent(query, 'categoryId', (value) => wholeNumber(value, 'categoryId', 1)),
    ...ifSent(query, 'maxPrice', (value) => wholeNumber(value, 'maxPrice', 0)),
  };
}

export function parseAdminFilter(query: Fields): AdminFilter {
  return {
    ...parseName(query),
    ...ifSent(query, 'status', (value) => readChoice(value, SALE_STATUSES, 'status')),
  };
}

export function parsePage(query: Fields): Page {
  const page = wholeNumber(query.page ?? '1', 'page', 1);
  const limit = wholeNumber(query.limit ?? String(DEFAULT_LIMIT), 'limit', 1);
  if (limit > MAX_LIMIT) throw new InvalidFieldError('limit');
  // The answer repeats the page number and the database multiplies it, so it must be exact.
  if (!Number.isSafeInteger(page * limit)) throw new InvalidFieldError('page');
  return { page, limit };
}

function parseName(query: Fields): { readonly nameKey?: string } {
  const { q } = ifSent(query, 'q', searchKey);
  return q === undefined ? {} : { nameKey: q };
}

function searchKey(value: unknown): string {
  const text = readText(value, 'q');
  const key = toSearchKey(text);
  if (key === '' || /[\p{Cc}\p{Cs}]/u.test(key)) throw new InvalidFieldError('q');
  return key;
}

// Nothing in the shop reaches the safe range, so a larger filter value means the same as its end.
function wholeNumber(value: unknown, field: string, minimum: number): number {
  const text = readText(value, field);
  if (!/^\d+$/.test(text) || Number(text) < minimum) throw new InvalidFieldError(field);
  return Math.min(Number(text), Number.MAX_SAFE_INTEGER);
}
