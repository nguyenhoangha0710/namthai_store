import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../dist/bootstrap.js';

test('GET /health responds over HTTP with the process status', async (t) => {
  const app = await createApp();
  t.after(() => app.close());
  await app.listen(0, '127.0.0.1');
  const response = await globalThis.fetch(`${await app.getUrl()}/health`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.deepEqual(await response.json(), { status: 'ok' });
});
