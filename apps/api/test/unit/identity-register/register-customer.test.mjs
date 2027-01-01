import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RegisterCustomer } from '../../../dist/modules/identity/application/register-customer.js';

function setup() {
  const calls = [];
  const accounts = { add: async (customer) => (calls.push(customer), 7) };
  const hasher = { hash: async (password) => (calls.push(password), 'hashed') };
  return { calls, register: new RegisterCustomer(accounts, hasher) };
}

test('AT-04: hashes the untouched password and stores a CUSTOMER', async () => {
  const { calls, register } = setup();
  const password = '  fifteen chars  ';
  const result = await register.execute(' Nam@Example.com ', password);
  assert.deepEqual(result, { accountId: 7, email: 'Nam@Example.com', role: 'CUSTOMER' });
  assert.equal(calls[0], password);
  assert.equal(calls[1].passwordHash, 'hashed');
  assert.equal(calls[1].role, 'CUSTOMER');
});

test('AT-37: input that breaks the policy is never hashed or stored', async () => {
  const { calls, register } = setup();
  await assert.rejects(register.execute('nam', 'a'.repeat(15)), { field: 'email' });
  await assert.rejects(register.execute('nam@example.com', 'short'), { field: 'password' });
  assert.deepEqual(calls, []);
});
