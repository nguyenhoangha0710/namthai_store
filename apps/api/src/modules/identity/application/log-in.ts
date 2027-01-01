import { randomUUID } from 'node:crypto';
import { toEmailKey } from '../domain/account';
import { sessionExpiresAt } from '../domain/session-policy';
import type { IssuedLogin, LoginIssuer } from './login-issuer';
import type { AccountRepository, AccountWithPassword } from './ports/account-repository';
import type { Clock } from './ports/clock';
import type { PasswordHasher } from './ports/password-hasher';
import type { RefreshTokens } from './ports/refresh-tokens';
import type { SessionRepository } from './ports/session-repository';

export class InvalidCredentialsError extends Error {}

export class LogIn {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionRepository,
    private readonly refreshTokens: RefreshTokens,
    private readonly issuer: LoginIssuer,
    private readonly clock: Clock,
  ) {}

  async execute(
    email: string,
    password: string,
    browserToken: string | undefined,
  ): Promise<IssuedLogin> {
    this.issuer.assertAvailable();
    const { accountId, role, email: storedEmail } = await this.authenticate(email, password);

    const now = this.clock.now();
    const session = { accountId, sid: randomUUID(), expiresAt: sessionExpiresAt(role, now) };
    const refresh = this.refreshTokens.create();
    const login = await this.issuer.issue(
      { ...session, email: storedEmail, role },
      refresh.value,
      now,
    );
    const replacedHash = browserToken === undefined ? null : this.refreshTokens.hash(browserToken);
    await this.sessions.open(
      { ...session, createdAt: now, refreshHash: refresh.hash },
      replacedHash,
    );
    return login;
  }

  // An unknown email costs the same time as a wrong password, so timing does not reveal accounts.
  private async authenticate(email: string, password: string): Promise<AccountWithPassword> {
    const account = await this.accounts.findByEmailKey(toEmailKey(email));
    const hash = account?.passwordHash ?? this.hasher.decoyHash;
    const matches = await this.hasher.verify(password, hash);
    if (!account || !matches) throw new InvalidCredentialsError();
    return account;
  }
}
