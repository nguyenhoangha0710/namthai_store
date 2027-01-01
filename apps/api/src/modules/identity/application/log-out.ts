import { isSessionActive } from '../domain/session-policy';
import type { Clock } from './ports/clock';
import type { RefreshTokens } from './ports/refresh-tokens';
import type { LockedSession, SessionRepository } from './ports/session-repository';
import { SessionRejectedError } from './session-rejected';

export class LogOut {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly refreshTokens: RefreshTokens,
    private readonly clock: Clock,
  ) {}

  async execute(token: string | undefined): Promise<void> {
    const hash = token === undefined ? null : this.refreshTokens.hash(token);
    const ended = hash && (await this.sessions.withLockedSession(hash, (it) => this.end(it)));
    if (!ended) throw new SessionRejectedError();
  }

  // A consumed token still ends its session, but is refused like any reused token (IDN-Q13).
  private async end(locked: LockedSession): Promise<boolean> {
    const now = this.clock.now();
    if (!isSessionActive(locked.session, now)) return false;
    await locked.revoke(now);
    return !locked.tokenConsumed;
  }
}
