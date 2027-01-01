import type { Page } from '../shared/page';
import { InvalidFieldError, toSearchKey } from '../shared/text';
import { type Fields, readText } from './request-fields';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export function parsePage(query: Fields): Page {
  const page = wholeNumber(query.page ?? '1', 'page', 1);
  const limit = wholeNumber(query.limit ?? String(DEFAULT_LIMIT), 'limit', 1);
  if (limit > MAX_LIMIT) throw new InvalidFieldError('limit');
  // The answer repeats the page number and the database multiplies it, so it must be exact.
  if (!Number.isSafeInteger(page * limit)) throw new InvalidFieldError('page');
  return { page, limit };
}

// Matches names regardless of case and accents (CAT-Q4).
export function readSearchKey(value: unknown, field: string): string {
  return searchable(toSearchKey(readText(value, field)), field);
}

// Codes are stored in upper case.
export function readCodePart(value: unknown, field: string): string {
  return searchable(readText(value, field).trim().toUpperCase(), field);
}

function searchable(text: string, field: string): string {
  if (text === '' || /[\p{Cc}\p{Cs}]/u.test(text)) throw new InvalidFieldError(field);
  return text;
}

// Nothing in the shop reaches the safe range, so a larger filter value means the same as its end.
export function wholeNumber(value: unknown, field: string, minimum: number): number {
  const text = readText(value, field);
  if (!/^\d+$/.test(text) || Number(text) < minimum) throw new InvalidFieldError(field);
  return Math.min(Number(text), Number.MAX_SAFE_INTEGER);
}
