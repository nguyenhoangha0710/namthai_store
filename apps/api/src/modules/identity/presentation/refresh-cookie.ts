import type { IncomingMessage } from 'node:http';
import type { IssuedLogin } from '../application/login-issuer';

const NAME = '__Host-nt_refresh';
const ATTRIBUTES = 'Secure; HttpOnly; SameSite=Lax; Path=/';

export const CLEARED_REFRESH_COOKIE = `${NAME}=; ${ATTRIBUTES}; Max-Age=0`;

export function refreshCookie({ refreshToken, issuedAt, sessionExpiresAt }: IssuedLogin): string {
  const seconds = Math.floor((sessionExpiresAt.getTime() - issuedAt.getTime()) / 1_000);
  return `${NAME}=${refreshToken}; ${ATTRIBUTES}; Max-Age=${seconds}`;
}

export function readRefreshCookie({ headers }: IncomingMessage): string | undefined {
  const pairs = (headers.cookie ?? '').split(';').map((pair) => pair.trim());
  return pairs.find((pair) => pair.startsWith(`${NAME}=`))?.slice(NAME.length + 1);
}
