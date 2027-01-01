import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { SignJWT, UnsecuredJWT } from 'jose';
import {
  JoseAccessTokens,
  parseJwtSecret,
} from '../../../dist/modules/identity/infrastructure/jose-access-tokens.js';
import { accessTokens, key, SID } from '../fakes.mjs';

const issued = new Date('2027-01-01T09:00:00Z');
const expiry = new Date('2027-01-01T09:10:00Z');

// Builds a valid token by default, so each case below breaks exactly one thing.
function forge({
  typ = 'at+jwt',
  iss = 'nt-store',
  aud = 'nt-store-api',
  sub = '1',
  ...rest
} = {}) {
  const { sid = SID, alg = 'HS256', signingKey = key, exp = expiry } = rest;
  const jwt = new SignJWT({ sid }).setProtectedHeader({ alg, typ }).setIssuer(iss).setAudience(aud);
  jwt.setSubject(sub).setIssuedAt(issued);
  if (exp) jwt.setExpirationTime(exp);
  return jwt.sign(signingKey);
}

test('accepts its own token until the exact expiry', async () => {
  const token = await accessTokens.sign({ accountId: 1, sid: SID }, issued, expiry);
  const before = new Date(expiry.getTime() - 1);
  assert.deepEqual(await accessTokens.verify(token, before), { accountId: 1, sid: SID });
  assert.equal(await accessTokens.verify(token, expiry), null);
});

test('refuses every token that breaks one rule', async () => {
  assert.notEqual(await accessTokens.verify(await forge(), issued), null);
  const unsigned = new UnsecuredJWT({ sid: SID }).setSubject('1').setIssuer('nt-store');
  unsigned.setAudience('nt-store-api').setIssuedAt(issued).setExpirationTime(expiry);
  const cases = {
    key: await forge({ signingKey: Buffer.alloc(32, 8) }),
    algorithm: await forge({ alg: 'HS512', signingKey: Buffer.alloc(64, 7) }),
    otherAlgorithmSameKey: await forge({ alg: 'HS384', signingKey: Buffer.alloc(48, 7) }),
    none: unsigned.encode(),
    type: await forge({ typ: 'JWT' }),
    issuer: await forge({ iss: 'other' }),
    audience: await forge({ aud: 'other' }),
    subject: await forge({ sub: 'abc' }),
    sid: await forge({ sid: 'abc' }),
    expiry: await forge({ exp: null }),
    garbage: 'a.b.c',
  };
  for (const [name, token] of Object.entries(cases)) {
    assert.equal(await accessTokens.verify(token, issued), null, name);
  }
});

test('IDN-Q7: the key is base64 of 32 bytes or more and never appears in the error', async () => {
  assert.equal(parseJwtSecret(undefined), undefined);
  assert.deepEqual(parseJwtSecret(key.toString('base64')), key);
  for (const secret of ['', 'my-secret', Buffer.alloc(31, 7).toString('base64')]) {
    assert.throws(
      () => parseJwtSecret(secret),
      ({ message }) => message.includes('NT_JWT_SECRET') && (!secret || !message.includes(secret)),
    );
  }
  const unconfigured = new JoseAccessTokens(undefined);
  assert.throws(() => unconfigured.assertAvailable(), /NT_JWT_SECRET/);
});
