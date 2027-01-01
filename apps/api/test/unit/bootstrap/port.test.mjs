import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePort } from '../../../dist/bootstrap.js';

test('uses port 3000 by default and accepts an explicit port', () => {
  assert.equal(parsePort(undefined), 3000);
  assert.equal(parsePort('4100'), 4100);
});

test('rejects invalid PORT values before starting Nest', () => {
  for (const value of ['', '0', '-1', '65536', '1e3', '5.5', '3000x']) {
    assert.throws(() => parsePort(value), /PORT/);
  }
});
