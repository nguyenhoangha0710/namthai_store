import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SlidingWindowLimiter } from '../../../dist/modules/identity/presentation/sliding-window-limiter.js';

test('IDN-Q6: the sixth attempt is refused and a hit leaves at exactly 15 minutes', () => {
  const window = 15 * 60_000;
  let now = 0;
  const limiter = new SlidingWindowLimiter(5, window, () => now);
  for (let i = 0; i < 5; i += 1) {
    now = i * 1_000;
    assert.equal(limiter.tryAcquire('a'), true);
  }
  assert.equal(limiter.tryAcquire('a'), false);
  assert.equal(limiter.tryAcquire('b'), true);

  now = window - 1;
  assert.equal(limiter.tryAcquire('a'), false);
  now = window;
  assert.equal(limiter.tryAcquire('a'), true);
  assert.equal(limiter.tryAcquire('a'), false);
});
