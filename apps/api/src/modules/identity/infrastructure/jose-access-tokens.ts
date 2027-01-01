import { jwtVerify, SignJWT } from 'jose';
import type { AccessClaims, AccessTokens } from '../application/ports/access-tokens';
import { ServiceUnavailableError } from '../application/ports/service-unavailable';

const ALGORITHM = 'HS256';
const TYPE = 'at+jwt';
const ISSUER = 'nt-store';
const AUDIENCE = 'nt-store-api';
const MIN_KEY_BYTES = 32;
const ACCOUNT_ID = /^[1-9]\d{0,15}$/;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// The error never repeats the value, because it is a secret.
export function parseJwtSecret(value: string | undefined): Uint8Array | undefined {
  if (value === undefined) return undefined;
  const key = Buffer.from(value, 'base64');
  if (key.length < MIN_KEY_BYTES || key.toString('base64') !== value) {
    throw new Error('NT_JWT_SECRET must be base64 of at least 32 random bytes');
  }
  return key;
}

export class JoseAccessTokens implements AccessTokens {
  constructor(private readonly key: Uint8Array | undefined) {}

  assertAvailable(): void {
    this.requireKey();
  }

  async sign({ accountId, sid }: AccessClaims, issuedAt: Date, expiresAt: Date): Promise<string> {
    return new SignJWT({ sid })
      .setProtectedHeader({ alg: ALGORITHM, typ: TYPE })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setSubject(String(accountId))
      .setIssuedAt(issuedAt)
      .setExpirationTime(expiresAt)
      .sign(this.requireKey());
  }

  async verify(token: string, now: Date): Promise<AccessClaims | null> {
    const key = this.requireKey();
    try {
      const { payload } = await jwtVerify(token, key, {
        algorithms: [ALGORITHM],
        typ: TYPE,
        issuer: ISSUER,
        audience: AUDIENCE,
        requiredClaims: ['iat', 'exp'],
        currentDate: now,
      });
      const { sub, sid } = payload;
      if (!sub || !ACCOUNT_ID.test(sub) || typeof sid !== 'string' || !UUID.test(sid)) return null;
      return { accountId: Number(sub), sid };
    } catch {
      return null;
    }
  }

  private requireKey(): Uint8Array {
    if (!this.key) throw new ServiceUnavailableError('NT_JWT_SECRET is not set');
    return this.key;
  }
}
