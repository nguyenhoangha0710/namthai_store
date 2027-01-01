import assert from 'node:assert/strict';
import process from 'node:process';
import { test } from 'node:test';
import { createApp } from '../../dist/bootstrap.js';
import { startApi } from '../support.mjs';

const valid = { email: 'nam@example.com', password: 'a'.repeat(15) };
const BAD_REQUEST = { status: 400, body: { code: 'BAD_REQUEST' } };
const CSRF_REJECTED = { status: 403, body: { code: 'CSRF_REJECTED' } };
const invalid = (field) => ({ status: 422, body: { code: 'INVALID_INPUT', field } });

test('refuses a write without the exact Origin and X-NT-Request, even with broken JSON', async (t) => {
  const api = await startApi(t);
  for (const headers of [
    { origin: 'https://evil.example' },
    { origin: 'https://nt-store.example.evil.example' },
    { 'x-nt-request': '0' },
  ]) {
    assert.deepEqual(await api.register('{', headers), CSRF_REJECTED);
  }
  for (const headers of [{ 'x-nt-request': '1' }, { origin: 'https://nt-store.example' }]) {
    const response = await globalThis.fetch(`${api.url}/api/v1/accounts`, {
      method: 'POST',
      headers,
    });
    assert.equal(response.status, 403);
  }
});

test('refuses another media type with 415 and no body', async (t) => {
  const api = await startApi(t);
  for (const type of ['text/plain', 'application/json; charset=latin1']) {
    const result = await api.register(valid, { 'content-type': type });
    assert.deepEqual(result, { status: 415, body: '' }, type);
  }
});

test('AT-37: refuses a self-assigned role and bodies outside the contract', async (t) => {
  const api = await startApi(t);
  assert.deepEqual(await api.register({ ...valid, role: 'ADMIN' }), BAD_REQUEST);
  const oversized = { ...valid, password: 'a'.repeat(200_000) };
  assert.deepEqual(await api.register(oversized), BAD_REQUEST);
  for (const body of ['[]', '1', 'null']) assert.deepEqual(await api.register(body), BAD_REQUEST);
});

test('reports the first missing or invalid field with 422', async (t) => {
  const api = await startApi(t);
  assert.deepEqual(await api.register({}), invalid('email'));
  assert.deepEqual(await api.register({ ...valid, email: 1 }), invalid('email'));
  assert.deepEqual(await api.register({ email: valid.email }), invalid('password'));
  assert.deepEqual(await api.register({ ...valid, password: 'a'.repeat(14) }), invalid('password'));
});

test('IDN-Q6: counts invalid fields but not broken JSON, and ignores X-Forwarded-For', async (t) => {
  const api = await startApi(t);
  for (let i = 0; i < 6; i += 1) assert.deepEqual(await api.register('{'), BAD_REQUEST);
  assert.equal((await api.register({ ...valid, role: 'ADMIN' })).status, 400);
  for (let i = 0; i < 4; i += 1) assert.equal((await api.register({})).status, 422);
  const sixth = await api.register(valid, { 'x-forwarded-for': '203.0.113.9' });
  assert.deepEqual(sixth, { status: 429, body: { code: 'RATE_LIMITED' } });
});

test('without a database /health works and registration answers 503', async (t) => {
  const failure = { status: 503, body: { code: 'TEMPORARILY_UNAVAILABLE' } };
  for (const databaseUrl of [undefined, 'postgres://user:secret@127.0.0.1:1/none']) {
    const api = await startApi(t, databaseUrl);
    assert.equal((await globalThis.fetch(`${api.url}/health`)).status, 200);
    assert.deepEqual(await api.register(valid), failure);
  }
});

test('refuses to start when NT_WEB_ORIGIN is not an origin', async () => {
  process.env.NT_WEB_ORIGIN = 'https://nt-store.example/path';
  await assert.rejects(createApp(), /NT_WEB_ORIGIN/);
});
