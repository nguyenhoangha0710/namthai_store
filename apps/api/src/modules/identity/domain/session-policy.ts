import type { Role } from './account';

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const CUSTOMER_LIFETIME = 7 * 24 * HOUR;
const ADMIN_LIFETIME = 8 * HOUR;
const ADMIN_IDLE_LIMIT = 30 * MINUTE;
const ACCESS_LIFETIME = 10 * MINUTE;

export function sessionExpiresAt(role: Role, createdAt: Date): Date {
  const lifetime = role === 'ADMIN' ? ADMIN_LIFETIME : CUSTOMER_LIFETIME;
  return new Date(createdAt.getTime() + lifetime);
}

// JWT times are whole seconds, so round down instead of outliving the session.
export function accessExpiresAt(now: Date, sessionExpiry: Date): Date {
  const expiry = Math.min(now.getTime() + ACCESS_LIFETIME, sessionExpiry.getTime());
  return new Date(Math.floor(expiry / SECOND) * SECOND);
}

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

// Activity at or before this moment is too old to keep an admin session open.
export function adminIdleCutoff(now: Date): Date {
  return new Date(now.getTime() - ADMIN_IDLE_LIMIT);
}
