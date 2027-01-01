import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  InvalidCredentialsError,
  LogIn,
} from '../../../dist/modules/identity/application/log-in.js';
import { clockAt, issuer, refreshTokens } from '../fakes.mjs';

const stored = { accountId: 1, email: 'Nam@Example.com', role: 'CUSTOMER', passwordHash: 'real' };

function setup(account = stored, time = '2027-01-01T09:00:00.500Z') {
  const calls = { opened: [], verified: [] };
  const accounts = {
    findByEmailKey: async (key) => (key === 'nam@example.com' ? account : null),
  };
  const hasher = {
    decoyHash: 'decoy',
    verify: async (password, hash) => (calls.verified.push(hash), password === 'right'),
  };
  const sessions = { open: async (...args) => void calls.opened.push(args) };
  const logIn = new LogIn(accounts, hasher, sessions, refreshTokens, issuer, clockAt(time));
  return { calls, logIn };
}

test('IDN-Q1: finds the account by its key and opens a 168 hour session', async () => {
  const { calls, logIn } = setup();
  const login = await logIn.execute(' nam@example.com ', 'right', undefined);
  assert.deepEqual(login.account, { accountId: 1, email: 'Nam@Example.com', role: 'CUSTOMER' });
  assert.equal(login.sessionExpiresAt.toISOString(), '2027-01-08T09:00:00.500Z');
  assert.equal(login.accessExpiresAt.toISOString(), '2027-01-01T09:10:00.000Z');
  const [[session, replaced]] = calls.opened;
  assert.equal(replaced, null);
  assert.deepEqual(session.refreshHash, refreshTokens.hash(login.refreshToken));
});

test('an admin session lasts 8 hours', async () => {
  const { logIn } = setup({ ...stored, role: 'ADMIN' });
  const login = await logIn.execute('nam@example.com', 'right', undefined);
  assert.equal(login.sessionExpiresAt.toISOString(), '2027-01-01T17:00:00.500Z');
});

test('AT-04, IDN-Q10: a wrong password and an unknown email fail alike after one hash', async () => {
  const { calls, logIn } = setup();
  const wrong = [
    ['nam@example.com', 'wrong'],
    ['nobody@example.com', 'right'],
  ];
  for (const [email, password] of wrong) {
    await assert.rejects(logIn.execute(email, password, undefined), InvalidCredentialsError);
  }
  assert.deepEqual(calls, { opened: [], verified: ['real', 'decoy'] });
});

test('IDN-Q11: passes on the browser token to replace and ignores a malformed one', async () => {
  const { calls, logIn } = setup();
  const { value, hash } = refreshTokens.create();
  await logIn.execute('nam@example.com', 'right', value);
  await logIn.execute('nam@example.com', 'right', 'junk');
  assert.deepEqual(
    calls.opened.map(([, replaced]) => replaced),
    [hash, null],
  );
});
