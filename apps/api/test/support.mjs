import process from 'node:process';
import { createApp } from '../dist/bootstrap.js';

const ORIGIN = 'https://nt-store.example';

// Starts the API on a free port. Each app has its own rate limit counter.
export async function startApi(t, databaseUrl) {
  process.env.NT_WEB_ORIGIN = ORIGIN;
  if (databaseUrl) process.env.NT_DATABASE_URL = databaseUrl;
  else delete process.env.NT_DATABASE_URL;
  const app = await createApp();
  t.after(() => app.close());
  await app.listen(0, '127.0.0.1');
  const url = await app.getUrl();

  return {
    url,
    async register(body, headers = {}) {
      const response = await globalThis.fetch(`${url}/api/v1/accounts`, {
        method: 'POST',
        headers: {
          origin: ORIGIN,
          'x-nt-request': '1',
          'content-type': 'application/json',
          ...headers,
        },
        body: typeof body === 'string' ? body : JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, body: text && JSON.parse(text) };
    },
  };
}
