import type { Account } from '../../domain/account';

export type NewSession = {
  readonly accountId: number;
  readonly sid: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly refreshHash: Uint8Array;
};

export type StoredSession = Account & {
  readonly sid: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly lastActivityAt: Date;
  readonly revokedAt: Date | null;
};

/** A session held under a row lock, together with the refresh token that was presented. */
export interface LockedSession {
  readonly session: StoredSession;
  readonly tokenConsumed: boolean;

  revoke(at: Date): Promise<void>;

  /** Consumes the presented token and stores its replacement. */
  rotate(newHash: Uint8Array, at: Date): Promise<void>;
}

/** Every method throws ServiceUnavailableError when storage fails. */
export interface SessionRepository {
  /** In one transaction, revokes the session that owns replacedHash, if any, and stores the new one. */
  open(session: NewSession, replacedHash: Uint8Array | null): Promise<void>;

  findBySid(sid: string): Promise<StoredSession | null>;

  /**
   * Moves the last activity of a session that is still usable forward to now.
   * Returns false, changing nothing, when it was revoked, expired or idle since idleCutoff.
   */
  recordActivity(sid: string, now: Date, idleCutoff: Date): Promise<boolean>;

  /**
   * Runs work in one transaction while no other request can change the session.
   * Commits when work returns, so return a refusal instead of throwing it.
   * Returns null without calling work when the token is unknown.
   */
  withLockedSession<T>(
    tokenHash: Uint8Array,
    work: (locked: LockedSession) => Promise<T>,
  ): Promise<T | null>;
}
