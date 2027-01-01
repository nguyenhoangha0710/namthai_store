import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSessionActive } from '../../../dist/modules/identity/domain/session-policy.js';

const createdAt = new Date('2026-01-01T09:00:00Z');
const customer = { role: 'CUSTOMER', createdAt, revokedAt: null };
const admin = {
  role: 'ADMIN',
  createdAt,
  lastActivityAt: new Date('2026-01-01T09:20:00Z'),
  revokedAt: null,
};

test('AT-74: customer session expires exactly 168 hours after login', () => {
  assert.equal(isSessionActive(customer, new Date('2026-01-08T08:59:59.999Z')), true);
  assert.equal(isSessionActive(customer, new Date('2026-01-08T09:00:00Z')), false);
});

test('AT-75: checking the session does not reset the 30-minute admin idle limit', () => {
  assert.equal(isSessionActive(admin, new Date('2026-01-01T09:40:00Z')), true);
  assert.equal(isSessionActive(admin, new Date('2026-01-01T09:49:59.999Z')), true);
  assert.equal(isSessionActive(admin, new Date('2026-01-01T09:50:00Z')), false);
});

test('AT-76: recent activity cannot extend the 8-hour admin session', () => {
  const activeAdmin = { ...admin, lastActivityAt: new Date('2026-01-01T16:55:00Z') };
  assert.equal(isSessionActive(activeAdmin, new Date('2026-01-01T16:59:59.999Z')), true);
  assert.equal(isSessionActive(activeAdmin, new Date('2026-01-01T17:00:00Z')), false);
});

test('AT-73: revoking one session leaves another session active', () => {
  const now = new Date('2026-01-01T09:10:00Z');
  const phone = { ...customer, revokedAt: now };
  assert.equal(isSessionActive(phone, now), false);
  assert.equal(isSessionActive(customer, now), true);
});
