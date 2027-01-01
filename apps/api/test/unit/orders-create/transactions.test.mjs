import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QueryFailedError } from 'typeorm';
import { Transactions } from '../../../dist/database/transactions.js';
import { ServiceUnavailableError } from '../../../dist/shared/service-unavailable.js';

const failure = (code) => new QueryFailedError('SELECT', [], Object.assign(new Error(), { code }));
const source = { transaction: (work) => work({}) };
const transactions = new Transactions({ connect: async () => source });

async function attempts(method, errors) {
  let count = 0;
  const outcome = await transactions[method](async () => {
    count += 1;
    const error = errors[count - 1];
    if (error) throw error;
    return 'done';
  }).catch((error) => error);
  return [count, outcome];
}

test('ORD-Q8: starts over at most twice when transactions blocked each other', async () => {
  const deadlock = failure('40P01');
  assert.deepEqual(await attempts('writeRetrying', [deadlock, failure('40001')]), [3, 'done']);
  const [count, outcome] = await attempts('writeRetrying', [deadlock, deadlock, deadlock]);
  assert.equal(count, 3);
  assert.ok(outcome instanceof ServiceUnavailableError);
});

test('does not repeat after any other failure, nor for other use cases', async () => {
  class RefusedError extends Error {}
  const [refusals, refusal] = await attempts('writeRetrying', [new RefusedError()]);
  assert.equal(refusals, 1);
  assert.ok(refusal instanceof RefusedError);
  assert.equal((await attempts('writeRetrying', [failure('23505')]))[0], 1);
  assert.equal((await attempts('write', [failure('40P01')]))[0], 1);
});
