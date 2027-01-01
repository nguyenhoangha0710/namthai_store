import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Authenticate } from '../../../dist/modules/identity/application/authenticate.js';
import { SessionRejectedError } from '../../../dist/modules/identity/application/session-rejected.js';
import { accessTokens, clockAt, customerSession, SID } from '../fakes.mjs';

const now = '2027-01-01T09:05:00Z';
const token = await accessTokens.sign(
  { accountId: 1, sid: SID },
  new Date('2027-01-01T09:00:00Z'),
  new Date('2027-01-01T09:10:00Z'),
);

function authenticate(session, accessToken = token) {
  let lookups = 0;
  const sessions = { findBySid: async () => ((lookups += 1), session) };
  const result = new Authenticate(accessTokens, sessions, clockAt(now)).execute(accessToken);
  return { result, lookups: () => lookups };
}

test('returns the identity stored on the server', async () => {
  const { result } = authenticate(customerSession);
  assert.deepEqual(await result, {
    accountId: 1,
    email: 'nam@example.com',
    role: 'CUSTOMER',
    sid: SID,
  });
});

test('AT-73: refuses a revoked, unknown or foreign session although the JWT is valid', async () => {
  const revoked = { ...customerSession, revokedAt: new Date(now) };
  for (const session of [revoked, null, { ...customerSession, accountId: 2 }]) {
    await assert.rejects(authenticate(session).result, SessionRejectedError);
  }
});

test('an invalid JWT is refused before the session is read', async () => {
  const { result, lookups } = authenticate(customerSession, 'a.b.c');
  await assert.rejects(result, SessionRejectedError);
  assert.equal(lookups(), 0);
});
