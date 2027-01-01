import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAdjustment } from '../../../dist/application/stock/presentation/stock-input.js';
import {
  AdjustInventory,
  StockNotFoundError,
} from '../../../dist/modules/inventory/application/adjust-inventory.js';
import { adjust, BelowReservedError } from '../../../dist/modules/inventory/domain/balance.js';

const invalid = (field) => (error) => error.field === field;
const change = (delta) => ({ delta, reason: 'Kiểm tra' });

test('AT-29: goods come in and go out, down to what is reserved', () => {
  const more = adjust({ onHand: 5, reserved: 2 }, change(2));
  assert.deepEqual(more, { onHand: 7, reserved: 2 });
  assert.deepEqual(adjust(more, change(-5)), { onHand: 2, reserved: 2 });
});

test('AT-20: reserved goods cannot be taken out', () => {
  assert.throws(() => adjust({ onHand: 5, reserved: 2 }, change(-4)), BelowReservedError);
  assert.throws(() => adjust({ onHand: 0, reserved: 0 }, change(-1)), BelowReservedError);
});

test('INV-Q4: a SKU holds at most a million', () => {
  const nearlyFull = { onHand: 999_999, reserved: 0 };
  assert.equal(adjust(nearlyFull, change(1)).onHand, 1_000_000);
  assert.throws(() => adjust(nearlyFull, change(2)), invalid('delta'));
});

test('AT-33: reads a whole number and a reason', () => {
  const reason = 'Nhập đầu kỳ';
  assert.deepEqual(parseAdjustment({ delta: 5, reason: ` ${reason} ` }), { delta: 5, reason });
  for (const delta of [-1_000_000, 1_000_000]) {
    assert.equal(parseAdjustment({ delta, reason }).delta, delta);
  }
  for (const delta of [0, 1.5, '2', null, undefined, 1_000_001, -1_000_001, Infinity]) {
    assert.throws(() => parseAdjustment({ delta, reason }), invalid('delta'), String(delta));
  }
  assert.equal(parseAdjustment({ delta: 1, reason: 'đ'.repeat(500) }).reason.length, 500);
  for (const bad of ['', ' \n ', 'a\nb', 'x'.repeat(501), 7, undefined]) {
    assert.throws(() => parseAdjustment({ delta: 1, reason: bad }), invalid('reason'));
  }
  for (const body of [null, [], { delta: 1, reason, actorId: 9 }]) {
    assert.throws(
      () => parseAdjustment(body),
      (error) => error.getStatus() === 400,
    );
  }
});

function adjusting(balance) {
  const calls = [];
  const recorded = { eventId: 11, occurredAt: new Date(0) };
  const inventory = new AdjustInventory({
    lock: async () => balance,
    saveOnHand: async (...args) => void calls.push(['saveOnHand', ...args]),
    record: async (...args) => (calls.push(['record', ...args]), recorded),
  });
  return { inventory, calls, recorded };
}

test('stores the new balance together with who changed it and why', async () => {
  const { inventory, calls, recorded } = adjusting({ onHand: 5, reserved: 2 });
  const balance = { onHand: 7, reserved: 2 };
  assert.deepEqual(await inventory.execute(41, change(2), 1), {
    ...change(2),
    ...recorded,
    balance,
  });
  assert.deepEqual(calls, [
    ['saveOnHand', 41, 7],
    ['record', 41, change(2), 1],
  ]);
});

test('a refused adjustment writes nothing', async () => {
  const refused = adjusting({ onHand: 5, reserved: 2 });
  await assert.rejects(refused.inventory.execute(41, change(-4), 1), BelowReservedError);
  const missing = adjusting(null);
  await assert.rejects(missing.inventory.execute(41, change(1), 1), StockNotFoundError);
  assert.deepEqual([...refused.calls, ...missing.calls], []);
});
