import { readSearchKey, wholeNumber } from '../../../http/query-fields';
import { type Fields, ifSent, readChoice } from '../../../http/request-fields';
import type {
  AdminFilter,
  PublicFilter,
} from '../../../modules/catalog/application/ports/product-reader';
import { SALE_STATUSES } from '../../../modules/catalog/domain/sale-status';

// Parameters the contract does not know are ignored, because ad links add their own (CAT-Q12).
export function parsePublicFilter(query: Fields): PublicFilter {
  return {
    ...parseName(query),
    ...ifSent(query, 'sportId', (value) => wholeNumber(value, 'sportId', 1)),
    ...parseCategory(query),
    ...ifSent(query, 'maxPrice', (value) => wholeNumber(value, 'maxPrice', 0)),
  };
}

export function parseAdminFilter(query: Fields): AdminFilter {
  return {
    ...parseName(query),
    ...parseCategory(query),
    ...ifSent(query, 'status', (value) => readChoice(value, SALE_STATUSES, 'status')),
  };
}

function parseCategory(query: Fields): { readonly categoryId?: number } {
  return ifSent(query, 'categoryId', (value) => wholeNumber(value, 'categoryId', 1));
}

function parseName(query: Fields): { readonly nameKey?: string } {
  const { q } = ifSent(query, 'q', (value) => readSearchKey(value, 'q'));
  return q === undefined ? {} : { nameKey: q };
}
