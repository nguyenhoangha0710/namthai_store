const UNSTORABLE = /[\0\p{Cs}]/u;
const CONTROL = /[\p{Cc}\p{Cs}]/u;

export class InvalidFieldError extends Error {
  constructor(readonly field: string) {
    super(`Invalid catalog field: ${field}`);
  }
}

// One visible line. Composed accents, so equal looking words are equal strings.
export function singleLine(value: string, maxLength: number, field: string): string {
  const text = value.trim().normalize('NFC');
  if (text === '' || CONTROL.test(text) || codePoints(text) > maxLength) {
    throw new InvalidFieldError(field);
  }
  return text;
}

export function paragraph(value: string, maxLength: number, field: string): string | null {
  const text = value.trim().normalize('NFC');
  if (UNSTORABLE.test(text) || codePoints(text) > maxLength) throw new InvalidFieldError(field);
  return text === '' ? null : text;
}

// Makes "giay da bong" and "Giày  Đá Bóng" the same text (CAT-Q4).
export function toSearchKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function codePoints(value: string): number {
  return [...value].length;
}
