import { InvalidFieldError } from '../../../shared/text';

export const MAX_PICTURE_BYTES = 1_048_576;
export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type PictureType = (typeof PICTURE_TYPES)[number];
export type Picture = { readonly mediaType: PictureType; readonly bytes: Buffer };

/** Trusts the first bytes and not the sender, so a page or an SVG with a script cannot get in. */
export function readPicture(bytes: Buffer): Picture {
  const mediaType = typeOf(bytes);
  if (!mediaType || bytes.length > MAX_PICTURE_BYTES) throw new InvalidFieldError('image');
  return { mediaType, bytes };
}

function typeOf(bytes: Buffer): PictureType | undefined {
  const text = (start: number, end: number) => bytes.toString('latin1', start, end);
  if (text(0, 3) === '\xff\xd8\xff') return 'image/jpeg';
  if (text(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'image/webp';
  return undefined;
}
