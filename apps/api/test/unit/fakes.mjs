import { Buffer } from 'node:buffer';
import { LoginIssuer } from '../../dist/modules/identity/application/login-issuer.js';
import { JoseAccessTokens } from '../../dist/modules/identity/infrastructure/jose-access-tokens.js';
import { Sha256RefreshTokens } from '../../dist/modules/identity/infrastructure/sha256-refresh-tokens.js';

export const key = Buffer.alloc(32, 7);
export const accessTokens = new JoseAccessTokens(key);
export const refreshTokens = new Sha256RefreshTokens();
export const issuer = new LoginIssuer(accessTokens);
export const SID = '0b6f4f0e-7d1c-4b53-9d0a-5a8f6f1f2c3d';
export const clockAt = (iso) => ({ now: () => new Date(iso) });

export const customerSession = {
  accountId: 1,
  email: 'nam@example.com',
  role: 'CUSTOMER',
  sid: SID,
  createdAt: new Date('2027-01-01T09:00:00Z'),
  expiresAt: new Date('2027-01-08T09:00:00Z'),
  lastActivityAt: new Date('2027-01-01T09:00:00Z'),
  revokedAt: null,
};

// Holds one session and records what the use case asked storage to do.
export function lockedSession(session, tokenConsumed = false) {
  const calls = [];
  const sessions = {
    withLockedSession: async (_hash, work) =>
      work({
        session,
        tokenConsumed,
        revoke: async () => void calls.push('revoke'),
        rotate: async () => void calls.push('rotate'),
      }),
  };
  return { calls, sessions };
}
