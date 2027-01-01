import { createHash, randomBytes } from 'node:crypto';
import type { NewRefreshToken, RefreshTokens } from '../application/ports/refresh-tokens';

const TOKEN_BYTES = 32;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

// A fast hash is enough here, because 32 random bytes cannot be guessed like a password.
export class Sha256RefreshTokens implements RefreshTokens {
  create(): NewRefreshToken {
    const value = randomBytes(TOKEN_BYTES).toString('base64url');
    return { value, hash: sha256(value) };
  }

  hash(value: string): Uint8Array | null {
    return TOKEN.test(value) ? sha256(value) : null;
  }
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}
