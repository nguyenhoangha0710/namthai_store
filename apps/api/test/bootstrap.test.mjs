import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp, parsePort } from '../dist/bootstrap.js';

test('uses port 3000 by default and accepts an explicit port', () => {
  assert.equal(parsePort(undefined), 3000);
  assert.equal(parsePort('4100'), 4100);
});

test('rejects invalid PORT values before starting Nest', () => {
  for (const value of ['', '0', '-1', '65536', '1e3', '5.5', '3000x']) {
    assert.throws(() => parsePort(value), /PORT/);
  }
});

test('GET /health responds over HTTP with the process status', async (t) => {
  const app = await createApp();
  t.after(() => app.close());
  await app.listen(0, '127.0.0.1');
  const response = await globalThis.fetch(`${await app.getUrl()}/health`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.deepEqual(await response.json(), { status: 'ok' });
});
