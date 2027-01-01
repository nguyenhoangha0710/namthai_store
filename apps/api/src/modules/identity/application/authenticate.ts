import type { Account } from '../domain/account';
import { isSessionActive } from '../domain/session-policy';
import type { AccessTokens } from './ports/access-tokens';
import type { Clock } from './ports/clock';
import type { SessionRepository } from './ports/session-repository';
import { SessionRejectedError } from './session-rejected';

export type Identity = Account & { readonly sid: string };

// Reads the session every time, so a revoked session stops working at once.
export class Authenticate {
  constructor(
    private readonly accessTokens: AccessTokens,
    private readonly sessions: SessionRepository,
    private readonly clock: Clock,
  ) {}

  async execute(accessToken: string): Promise<Identity> {
    const claims = await this.accessTokens.verify(accessToken, this.clock.now());
    const session = claims && (await this.sessions.findBySid(claims.sid));
    if (
      !session ||
      session.accountId !== claims.accountId ||
      !isSessionActive(session, this.clock.now())
    ) {
      throw new SessionRejectedError();
    }
    const { accountId, email, role, sid } = session;
    return { accountId, email, role, sid };
  }
}
