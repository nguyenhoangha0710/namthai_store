import type { Account } from '../../shared/api/schema';

const ADMIN_HOME = '/quan-tri/phieu';

/** Where the login link should bring the visitor back to. */
export const loginPath = (from: string): string => `/dang-nhap?next=${encodeURIComponent(from)}`;

/** Only a path inside this site is accepted, so a crafted link cannot send people elsewhere. */
export function pageAfterLogin(next: string | null, role: Account['role']): string {
  const inside = next !== null && /^\/(?![/\\])/.test(next) ? next : undefined;
  if (role === 'ADMIN') return inside?.startsWith('/quan-tri') ? inside : ADMIN_HOME;
  return inside ?? '/';
}
