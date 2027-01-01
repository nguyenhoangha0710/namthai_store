const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CUSTOMER_LIFETIME = 7 * 24 * HOUR;
const ADMIN_LIFETIME = 8 * HOUR;
const ADMIN_IDLE_LIMIT = 30 * MINUTE;

type Session = {
  readonly createdAt: Date;
  readonly revokedAt: Date | null;
} & ({ readonly role: 'CUSTOMER' } | { readonly role: 'ADMIN'; readonly lastActivityAt: Date });

// Checking access or refreshing a token must not count as admin activity.
export function isSessionActive(session: Session, now: Date): boolean {
  if (session.revokedAt !== null) return false;

  const age = now.getTime() - session.createdAt.getTime();
  if (session.role === 'CUSTOMER') return age < CUSTOMER_LIFETIME;

  const idleTime = now.getTime() - session.lastActivityAt.getTime();
  return age < ADMIN_LIFETIME && idleTime < ADMIN_IDLE_LIMIT;
}
