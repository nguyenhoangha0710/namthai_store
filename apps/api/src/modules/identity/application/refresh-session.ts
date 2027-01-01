import { isSessionActive } from '../domain/session-policy';
import type { IssuedLogin, LoginIssuer } from './login-issuer';
import type { Clock } from './ports/clock';
import type { RefreshTokens } from './ports/refresh-tokens';
import type { LockedSession, SessionRepository } from './ports/session-repository';
import { SessionRejectedError } from './session-rejected';

export class RefreshSession {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly refreshTokens: RefreshTokens,
    private readonly issuer: LoginIssuer,
    private readonly clock: Clock,
  ) {}

  async execute(token: string | undefined): Promise<IssuedLogin> {
    this.issuer.assertAvailable();
    const hash = token === undefined ? null : this.refreshTokens.hash(token);
    const login = hash && (await this.sessions.withLockedSession(hash, (it) => this.rotate(it)));
    if (!login) throw new SessionRejectedError();
    return login;
  }

  private async rotate(locked: LockedSession): Promise<IssuedLogin | null> {
    // Read the time after the lock, because waiting for it may have passed the deadline.
    const now = this.clock.now();
    if (!isSessionActive(locked.session, now)) return null;
    if (locked.tokenConsumed) {
      await locked.revoke(now);
      return null;
    }
    const next = this.refreshTokens.create();
    // Sign before the commit, so a signing failure does not use up the old token.
    const login = await this.issuer.issue(locked.session, next.value, now);
    await locked.rotate(next.hash, now);
    return login;
  }
}
