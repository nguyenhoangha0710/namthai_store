import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AdminRequiredError,
  AuthorizeAdmin,
} from '../../../dist/modules/identity/application/authorize-admin.js';
import { SessionRejectedError } from '../../../dist/modules/identity/application/session-rejected.js';
import { clockAt, SID } from '../fakes.mjs';

function authorize(role, { background = false, stillOpen = true } = {}) {
  const calls = [];
  const identity = { accountId: 1, email: 'a@example.com', role, sid: SID };
  const sessions = { recordActivity: async (...args) => (calls.push(args), stillOpen) };
  const authenticate = { execute: async () => identity };
  const useCase = new AuthorizeAdmin(authenticate, sessions, clockAt('2027-01-01T09:30:00Z'));
  return { calls, identity, result: useCase.execute('token', { background }) };
}

test('IDN-Q15: an admin call moves the activity, with 30 minutes as the cutoff', async () => {
  const { calls, identity, result } = authorize('ADMIN');
  assert.equal(await result, identity);
  const [now, cutoff] = [new Date('2027-01-01T09:30:00Z'), new Date('2027-01-01T09:00:00Z')];
  assert.deepEqual(calls, [[SID, now, cutoff]]);
});

test('CAT-Q13: a background call is admitted without counting as activity', async () => {
  const { calls, result } = authorize('ADMIN', { background: true });
  await result;
  assert.deepEqual(calls, []);
});

test('AT-22: a customer is refused and records nothing', async () => {
  const { calls, result } = authorize('CUSTOMER');
  await assert.rejects(result, AdminRequiredError);
  assert.deepEqual(calls, []);
});

test('a session that ended after it was read is refused', async () => {
  await assert.rejects(authorize('ADMIN', { stillOpen: false }).result, SessionRejectedError);
});
