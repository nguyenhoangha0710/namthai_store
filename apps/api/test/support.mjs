import { Buffer } from 'node:buffer';
import process from 'node:process';
import pg from 'pg';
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

export const ADMIN = 'admin@example.com';

// An admin signed in to a fresh API, with short calls for the product operations.
export async function startAdmin(t, db) {
  const api = await startApi(t, db.url);
  await addAccount(db, ADMIN, 'ADMIN');
  const { access: token } = await api.open(ADMIN);
  const send = (method, path, body, options) =>
    api.call(method, `/admin${path}`, { token, body, ...options });
  const expect = async (status, pending) => {
    const { status: actual, body } = await pending;
    if (actual !== status) throw new Error(`Expected ${status}: ${actual} ${JSON.stringify(body)}`);
    return body;
  };
  const admin = {
    api,
    token,
    send,
    product: (fields) =>
      expect(201, send('POST', '/products', { name: 'Mẫu thử', categoryId: 2, ...fields })),
    sku: (productId, fields) =>
      expect(201, send('POST', `/products/${productId}/skus`, { priceVnd: 500_000, ...fields })),
    patchProduct: (id, changes) => send('PATCH', `/products/${id}`, changes),
    patchSku: (id, changes) => send('PATCH', `/skus/${id}`, changes),
    adjust: (skuId, delta, reason = 'Nhập bổ sung') =>
      send('POST', `/inventory/${skuId}/adjustments`, { delta, reason }),
    // A product on sale with the given SKUs, each with this many on hand. Returns the SKU ids.
    async stocked(skus, fields) {
      const product = await admin.onSale(
        fields,
        skus.map(([code, , more]) => ({ code, size: code, ...more })),
      );
      const ids = product.skus.map(({ skuId }) => skuId);
      for (const [index, [, onHand]] of skus.entries()) {
        if (onHand > 0) await expect(201, admin.adjust(ids[index], onHand));
      }
      return ids;
    },
    confirm: (ticketId) => send('POST', `/tickets/${ticketId}/confirmations`),
    reject: (ticketId, reason) => send('POST', `/tickets/${ticketId}/rejections`, { reason }),
    ticket: async (ticketId) => (await send('GET', `/tickets/${ticketId}`)).body,
    balance: async (skuId) => (await send('GET', `/inventory/${skuId}`)).body,
    read: async (id) => (await send('GET', `/products/${id}`)).body,
    // A product on sale with one SKU for each of the given fields.
    async onSale(fields, skus) {
      const { productId } = await admin.product(fields);
      for (const sku of skus) await admin.sku(productId, { status: 'ACTIVE', ...sku });
      return expect(200, admin.patchProduct(productId, { status: 'ACTIVE' }));
    },
  };
  return admin;
}

// Counts the statements that one call sends to PostgreSQL.
export async function countQueries(run) {
  const original = pg.Client.prototype.query;
  let count = 0;
  pg.Client.prototype.query = function (...args) {
    count += 1;
    return original.apply(this, args);
  };
  try {
    await run();
  } finally {
    pg.Client.prototype.query = original;
  }
  return count;
}

let lastKey = 0;

// A line of a purchase. 500.000 is the price that startAdmin gives a SKU.
export const line = (skuId, quantity = 1, expectedPrice = 500_000) => ({
  skuId,
  quantity,
  expectedPrice,
});

// A signed in customer with short calls for the cart and the tickets.
export async function startCustomer(db, api, email = 'nam@example.com') {
  const accountId = await addAccount(db, email);
  const session = await api.open(email);
  const call = (method, path, body, options) =>
    api.call(method, `/cart${path}`, { token: session.access, body, ...options });
  const send = (method, path, options) =>
    api.call(method, `/tickets${path}`, { token: session.access, ...options });
  // Every call is a purchase of its own unless the key is given.
  const purchase = (purchaseSource, items, key = `M${(lastKey += 1)}`) =>
    send('POST', '', { body: { purchaseSource, items }, headers: { 'idempotency-key': key } });
  return {
    accountId,
    session,
    call,
    send,
    checkOut: (items, key) => purchase('CART', items, key),
    buyNow: (item, key) => purchase('BUY_NOW', [item], key),
    cancel: (ticketId) => send('POST', `/${ticketId}/cancellations`),
    ticket: async (ticketId) => (await send('GET', `/${ticketId}`)).body,
    cart: async () => (await call('GET', '')).body,
    add: (skuId, quantityToAdd = 1) => call('POST', '/items', { skuId, quantityToAdd }),
    set: (skuId, quantity) => call('PUT', `/items/${skuId}`, { quantity }),
    remove: (skuId) => call('DELETE', `/items/${skuId}`),
  };
}
