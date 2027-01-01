import assert from 'node:assert/strict';
import process from 'node:process';
import { test } from 'node:test';
import { createApp } from '../../dist/bootstrap.js';
import { startApi, UNAUTHENTICATED } from '../support.mjs';

const answer = ({ status, body }) => [status, body];
const BAD_REQUEST = [400, { code: 'BAD_REQUEST' }];
const UNAVAILABLE = [503, { code: 'TEMPORARILY_UNAVAILABLE' }];
const invalid = (field) => [422, { code: 'INVALID_INPUT', field }];
const valid = { email: 'nam@example.com', password: 'x' };

test('sign-in checks the source, the body and then each field', async (t) => {
  const api = await startApi(t);
  const login = async (body, headers) => answer(await api.login('', { body, headers }));
  assert.deepEqual(await login('{', { 'x-nt-request': '0' }), [403, { code: 'CSRF_REJECTED' }]);
  assert.deepEqual(await login(valid, { 'content-type': 'text/plain' }), [415, '']);
  assert.deepEqual(await login('{'), BAD_REQUEST);
  assert.deepEqual(await login({ ...valid, role: 'ADMIN' }), BAD_REQUEST);
  assert.deepEqual(await login({}), invalid('email'));
  assert.deepEqual(await login({ ...valid, email: 'nam' }), invalid('email'));
  assert.deepEqual(await login({ email: valid.email }), invalid('password'));
  assert.deepEqual(await login({ ...valid, password: '' }), invalid('password'));
});

test('IDN-Q9: an outage never uses up sign-in attempts', async (t) => {
  const api = await startApi(t);
  for (let i = 0; i < 7; i += 1) {
    assert.deepEqual(answer(await api.login('nam@example.com')), UNAVAILABLE);
  }
});

test('IDN-Q12: refresh and logout refuse any body', async (t) => {
  const api = await startApi(t);
  for (const body of ['{}', '{']) {
    assert.deepEqual(answer(await api.refresh(undefined, { body })), BAD_REQUEST);
    assert.deepEqual(answer(await api.logout(undefined, { body })), BAD_REQUEST);
  }
  const text = { body: 'hi', headers: { 'content-type': 'text/plain' } };
  assert.deepEqual(answer(await api.refresh(undefined, text)), BAD_REQUEST);
});

test('IDN-Q14: the 31st refresh within a minute is refused', async (t) => {
  const api = await startApi(t);
  await api.refresh(undefined, { body: '{}' });
  for (let i = 0; i < 30; i += 1) {
    assert.deepEqual(answer(await api.refresh()), [401, UNAUTHENTICATED]);
  }
  assert.deepEqual(answer(await api.refresh()), [429, { code: 'RATE_LIMITED' }]);
});

test('IDN-Q7: without a key only operations that need a JWT answer 503', async (t) => {
  const api = await startApi(t, undefined, { jwtSecret: null });
  assert.equal((await globalThis.fetch(`${api.url}/health`)).status, 200);
  assert.deepEqual(answer(await api.login('nam@example.com')), UNAVAILABLE);
  assert.deepEqual(answer(await api.refresh('x'.repeat(43))), UNAVAILABLE);
  assert.deepEqual(answer(await api.me('a.b.c')), UNAVAILABLE);
  assert.deepEqual(answer(await api.logout()), [401, UNAUTHENTICATED]);
});

test('IDN-Q7: refuses to start with a weak key', async () => {
  process.env.NT_JWT_SECRET = 'weak';
  await assert.rejects(createApp(), /NT_JWT_SECRET/);
  delete process.env.NT_JWT_SECRET;
});
