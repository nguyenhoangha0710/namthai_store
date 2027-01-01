import { adminIdleCutoff } from '../domain/session-policy';
import type { Authenticate, Identity } from './authenticate';
import type { Clock } from './ports/clock';
import type { SessionRepository } from './ports/session-repository';
import { SessionRejectedError } from './session-rejected';

export class AdminRequiredError extends Error {}

// Admits admins only. A call the admin made on purpose keeps the session open (IDN-Q3, CAT-Q13).
export class AuthorizeAdmin {
  constructor(
    private readonly authenticate: Authenticate,
    private readonly sessions: SessionRepository,
    private readonly clock: Clock,
  ) {}

  async execute(accessToken: string, call: { readonly background: boolean }): Promise<Identity> {
    const identity = await this.authenticate.execute(accessToken);
    if (identity.role !== 'ADMIN') throw new AdminRequiredError();
    if (call.background) return identity;
    // The session may have ended since it was read, and must not come back to life.
    const now = this.clock.now();
    if (!(await this.sessions.recordActivity(identity.sid, now, adminIdleCutoff(now)))) {
      throw new SessionRejectedError();
    }
    return identity;
  }
}
