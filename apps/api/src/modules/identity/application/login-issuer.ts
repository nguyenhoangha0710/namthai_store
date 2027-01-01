import type { Account } from '../domain/account';
import { accessExpiresAt } from '../domain/session-policy';
import type { AccessTokens } from './ports/access-tokens';

export type IssuedLogin = {
  readonly account: Account;
  readonly accessToken: string;
  readonly accessExpiresAt: Date;
  readonly sessionExpiresAt: Date;
  readonly refreshToken: string;
  readonly issuedAt: Date;
};

type SessionToIssue = Account & { readonly sid: string; readonly expiresAt: Date };

// Sign-in and refresh answer with the same credentials, so they are built in one place.
export class LoginIssuer {
  constructor(private readonly accessTokens: AccessTokens) {}

  assertAvailable(): void {
    this.accessTokens.assertAvailable();
  }

  async issue(session: SessionToIssue, refreshToken: string, now: Date): Promise<IssuedLogin> {
    const { accountId, email, role, sid, expiresAt } = session;
    const accessExpiry = accessExpiresAt(now, expiresAt);
    return {
      account: { accountId, email, role },
      accessToken: await this.accessTokens.sign({ accountId, sid }, now, accessExpiry),
      accessExpiresAt: accessExpiry,
      sessionExpiresAt: expiresAt,
      refreshToken,
      issuedAt: now,
    };
  }
}
