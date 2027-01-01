import type { DataSource, EntityManager } from 'typeorm';
import type { Database } from '../../../../database/database';
import type {
  LockedSession,
  NewSession,
  SessionRepository,
  StoredSession,
} from '../../application/ports/session-repository';
import type { Role } from '../../domain/account';
import { toServiceUnavailable } from '../../../../database/storage-failure';

type SessionRow = {
  readonly id: string;
  readonly account_id: string;
  readonly email: string;
  readonly role: Role;
  readonly sid: string;
  readonly created_at: Date;
  readonly expires_at: Date;
  readonly last_activity_at: Date;
  readonly revoked_at: Date | null;
};

const SELECT_SESSION = `
  SELECT s.id, s.account_id, a.email, a.role, s.sid,
         s.created_at, s.expires_at, s.last_activity_at, s.revoked_at
  FROM sessions s JOIN accounts a ON a.id = s.account_id`;

// Plain SQL keeps the row lock and the conditional writes visible (ADR-007).
export class TypeOrmSessionRepository implements SessionRepository {
  constructor(private readonly database: Database) {}

  open(session: NewSession, replacedHash: Uint8Array | null): Promise<void> {
    return this.run((source) =>
      source.transaction(async (manager) => {
        if (replacedHash) await revokeOwner(manager, replacedHash, session.createdAt);
        const { accountId, sid, createdAt, expiresAt, refreshHash } = session;
        const [row] = await manager.query<{ id: string }[]>(
          `INSERT INTO sessions (account_id, sid, created_at, expires_at, last_activity_at)
           VALUES ($1, $2, $3, $4, $3) RETURNING id`,
          [accountId, sid, createdAt, expiresAt],
        );
        await addToken(manager, row?.id, refreshHash, createdAt);
      }),
    );
  }

  findBySid(sid: string): Promise<StoredSession | null> {
    return this.run(async (source) => {
      const [row] = await source.query<SessionRow[]>(`${SELECT_SESSION} WHERE s.sid = $1`, [sid]);
      return row ? toSession(row) : null;
    });
  }

  recordActivity(sid: string, now: Date, idleCutoff: Date): Promise<boolean> {
    return this.run(async (source) => {
      const rows = await source.query<unknown[]>(
        `WITH touched AS (
           UPDATE sessions SET last_activity_at = greatest(last_activity_at, $2)
           WHERE sid = $1 AND revoked_at IS NULL AND expires_at > $2 AND last_activity_at > $3
           RETURNING id
         )
         SELECT id FROM touched`,
        [sid, now, idleCutoff],
      );
      return rows.length > 0;
    });
  }

  withLockedSession<T>(
    tokenHash: Uint8Array,
    work: (locked: LockedSession) => Promise<T>,
  ): Promise<T | null> {
    return this.run((source) =>
      source.transaction(async (manager) => {
        const [row] = await manager.query<SessionRow[]>(
          `${SELECT_SESSION}
           WHERE s.id = (SELECT session_id FROM refresh_tokens WHERE token_hash = $1)
           FOR UPDATE OF s`,
          [tokenHash],
        );
        if (!row) return null;
        // Read the token only now. Another request may have consumed it while this one waited.
        const [token] = await manager.query<{ consumed_at: Date | null }[]>(
          'SELECT consumed_at FROM refresh_tokens WHERE token_hash = $1',
          [tokenHash],
        );
        return work({
          session: toSession(row),
          tokenConsumed: token?.consumed_at !== null,
          revoke: (at) => revoke(manager, row.id, at),
          rotate: async (newHash, at) => {
            await manager.query(
              'UPDATE refresh_tokens SET consumed_at = $2 WHERE token_hash = $1',
              [tokenHash, at],
            );
            await addToken(manager, row.id, newHash, at);
          },
        });
      }),
    );
  }

  private async run<T>(work: (source: DataSource) => Promise<T>): Promise<T> {
    try {
      return await work(await this.database.connect());
    } catch (error) {
      throw toServiceUnavailable(error);
    }
  }
}

async function revokeOwner(manager: EntityManager, tokenHash: Uint8Array, at: Date) {
  const [token] = await manager.query<{ session_id: string }[]>(
    'SELECT session_id FROM refresh_tokens WHERE token_hash = $1',
    [tokenHash],
  );
  if (token) await revoke(manager, token.session_id, at);
}

async function revoke(manager: EntityManager, sessionId: string, at: Date): Promise<void> {
  await manager.query('UPDATE sessions SET revoked_at = $2 WHERE id = $1 AND revoked_at IS NULL', [
    sessionId,
    at,
  ]);
}

async function addToken(
  manager: EntityManager,
  sessionId: string | undefined,
  hash: Uint8Array,
  issuedAt: Date,
): Promise<void> {
  await manager.query(
    'INSERT INTO refresh_tokens (session_id, token_hash, issued_at) VALUES ($1, $2, $3)',
    [sessionId, hash, issuedAt],
  );
}

function toSession(row: SessionRow): StoredSession {
  return {
    accountId: Number(row.account_id),
    email: row.email,
    role: row.role,
    sid: row.sid,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    lastActivityAt: row.last_activity_at,
    revokedAt: row.revoked_at,
  };
}
