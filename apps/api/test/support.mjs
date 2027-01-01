import { Buffer } from 'node:buffer';
import process from 'node:process';
import { createApp } from '../dist/bootstrap.js';
import { Clock } from '../dist/modules/identity/application/ports/clock.js';
import { Argon2PasswordHasher } from '../dist/modules/identity/infrastructure/argon2-password-hasher.js';

const ORIGIN = 'https://nt-store.example';
export const JWT_SECRET = Buffer.alloc(32, 7).toString('base64');
export const password = 'correct horse battery';
export const COOKIE = '__Host-nt_refresh';
export const UNAUTHENTICATED = { code: 'UNAUTHENTICATED' };

function setEnv(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

// Starts the API on a free port. Each app has its own rate limit counters and clock.
export async function startApi(t, databaseUrl, { jwtSecret = JWT_SECRET } = {}) {
  setEnv('NT_WEB_ORIGIN', ORIGIN);
  setEnv('NT_DATABASE_URL', databaseUrl);
  setEnv('NT_JWT_SECRET', jwtSecret ?? undefined);
  const app = await createApp();
  t.after(() => app.close());
  await app.listen(0, '127.0.0.1');
  const url = await app.getUrl();

  async function call(method, path, { body, headers, token, cookie } = {}) {
    const response = await globalThis.fetch(`${url}/api/v1${path}`, {
      method,
      headers: {
        ...(method !== 'GET' && { origin: ORIGIN, 'x-nt-request': '1' }),
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
        ...(cookie && { cookie: `theme=dark; ${COOKIE}=${cookie}` }),
        ...headers,
      },
      body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text && JSON.parse(text), headers: response.headers };
  }

  const api = {
    url,
    call,
    async register(body, headers) {
      const { status, body: answer } = await call('POST', '/accounts', { body, headers });
      return { status, body: answer };
    },
    login: (email, options) => call('POST', '/sessions', { body: { email, password }, ...options }),
    refresh: (cookie, options) => call('POST', '/sessions/refresh', { cookie, ...options }),
    logout: (cookie, options) => call('DELETE', '/sessions/current', { cookie, ...options }),
    me: (token, options) => call('GET', '/me', { token, ...options }),
    // Signs in and returns what a browser would keep.
    async open(email) {
      const response = await api.login(email);
      return { access: response.body.accessToken, refresh: refreshOf(response), response };
    },
    setTime(iso) {
      app.get(Clock).now = () => new Date(iso);
    },
  };
  return api;
}

export function refreshOf({ headers }) {
  return new RegExp(`^${COOKIE}=([\\w-]{43});`).exec(headers.get('set-cookie') ?? '')?.[1];
}

// Inserts accounts directly, because registration is not what these tests check.
export async function addAccount(db, email, role = 'CUSTOMER') {
  const hash = await new Argon2PasswordHasher().hash(password);
  const [row] = await db.query(
    `INSERT INTO accounts (email, email_key, password_hash, role)
     VALUES ($1, lower($1), $2, $3) RETURNING id`,
    [email, hash, role],
  );
  return Number(row.id);
}
