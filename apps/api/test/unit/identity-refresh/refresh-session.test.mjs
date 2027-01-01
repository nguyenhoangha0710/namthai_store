import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RefreshSession } from '../../../dist/modules/identity/application/refresh-session.js';
import { SessionRejectedError } from '../../../dist/modules/identity/application/session-rejected.js';
import { clockAt, customerSession, issuer, lockedSession, refreshTokens } from '../fakes.mjs';

const { value } = refreshTokens.create();

function setup(time, session = customerSession, consumed = false) {
  const { calls, sessions } = lockedSession(session, consumed);
  return { calls, refresh: new RefreshSession(sessions, refreshTokens, issuer, clockAt(time)) };
}

test('AT-74: rotates the token and keeps the absolute deadline', async () => {
  const { calls, refresh } = setup('2027-01-08T08:59:59.999Z');
  const login = await refresh.execute(value);
  assert.deepEqual(calls, ['rotate']);
  assert.notEqual(login.refreshToken, value);
  assert.equal(login.sessionExpiresAt, customerSession.expiresAt);
  assert.ok(login.accessExpiresAt <= customerSession.expiresAt);
});

test('AT-74: refuses at the exact deadline without writing', async () => {
  const { calls, refresh } = setup('2027-01-08T09:00:00Z');
  await assert.rejects(refresh.execute(value), SessionRejectedError);
  assert.deepEqual(calls, []);
});

test('AT-77: a consumed token revokes its session', async () => {
  const { calls, refresh } = setup('2027-01-01T09:05:00Z', customerSession, true);
  await assert.rejects(refresh.execute(value), SessionRejectedError);
  assert.deepEqual(calls, ['revoke']);
});

test('a missing or malformed token never reaches storage', async () => {
  const refresh = new RefreshSession({}, refreshTokens, issuer, clockAt('2027-01-01T09:05:00Z'));
  for (const token of [undefined, '', 'short', `${value}=`, `${value.slice(1)}!`]) {
    await assert.rejects(refresh.execute(token), SessionRejectedError);
  }
});
