import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LogOut } from '../../../dist/modules/identity/application/log-out.js';
import { SessionRejectedError } from '../../../dist/modules/identity/application/session-rejected.js';
import { clockAt, customerSession, lockedSession, refreshTokens } from '../fakes.mjs';

const { value } = refreshTokens.create();
const clock = clockAt('2027-01-01T09:05:00Z');

test('revokes the session of a valid token', async () => {
  const { calls, sessions } = lockedSession(customerSession);
  await new LogOut(sessions, refreshTokens, clock).execute(value);
  assert.deepEqual(calls, ['revoke']);
});

test('IDN-Q13: a consumed token revokes the session but is still refused', async () => {
  const { calls, sessions } = lockedSession(customerSession, true);
  const logOut = new LogOut(sessions, refreshTokens, clock);
  await assert.rejects(logOut.execute(value), SessionRejectedError);
  assert.deepEqual(calls, ['revoke']);
});

test('an ended session, an unknown token and a missing token are refused', async () => {
  const revoked = { ...customerSession, revokedAt: new Date('2027-01-01T09:01:00Z') };
  const { calls, sessions } = lockedSession(revoked);
  await assert.rejects(
    new LogOut(sessions, refreshTokens, clock).execute(value),
    SessionRejectedError,
  );
  assert.deepEqual(calls, []);
  const unknown = new LogOut({ withLockedSession: async () => null }, refreshTokens, clock);
  for (const token of [value, undefined]) {
    await assert.rejects(unknown.execute(token), SessionRejectedError);
  }
});
