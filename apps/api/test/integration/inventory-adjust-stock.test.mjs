import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';
import { options, useTestSchema } from '../database.mjs';
import { addAccount, startAdmin } from '../support.mjs';

const db = useTestSchema('inventory_adjust_stock');
const numbers = ({ onHand, reserved, available }) => [onHand, reserved, available];
const events = () => db.query('SELECT * FROM stock_events ORDER BY id');
const setStock = (onHand, reserved) =>
  db.query('UPDATE inventory SET on_hand = $1, reserved = $2', [onHand, reserved]);

async function startWithSku(t) {
  const admin = await startAdmin(t, db);
  const { skus } = await admin.onSale({ name: 'Giày' }, [{ code: 'G41', size: '41' }]);
  return { admin, skuId: skus[0].skuId };
}

test('AT-50: the first delivery needs a reason and reaches the shop', options, async (t) => {
  const { admin, skuId } = await startWithSku(t);
  const path = `/inventory/${skuId}/adjustments`;
  const refused = await admin.send('POST', path, { delta: 5 });
  assert.deepEqual([refused.status, refused.body.field], [422, 'reason']);
  assert.deepEqual(numbers(await admin.balance(skuId)), [0, 0, 0]);

  const { status, body, headers } = await admin.adjust(skuId, 5, ' Nhập đầu kỳ ');
  const [event] = await events();
  assert.equal(status, 201);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.deepEqual(body, {
    eventId: 1,
    occurredAt: event.occurred_at.toISOString(),
    delta: 5,
    reason: 'Nhập đầu kỳ',
    balance: await admin.balance(skuId),
  });
  assert.deepEqual(numbers(body.balance), [5, 0, 5]);
  const [{ id: adminId }] = await db.accounts();
  const { actor_id, kind, delta_hand, delta_held, reason } = event;
  assert.deepEqual(
    [actor_id, kind, delta_hand, delta_held, reason],
    [adminId, 'ADJUST', 5, 0, 'Nhập đầu kỳ'],
  );
  const shop = await admin.api.call('GET', '/products');
  assert.equal(shop.body.items[0].skus[0].available, 5);
});

test('AT-20, AT-29: takes out everything except what is reserved', options, async (t) => {
  const { admin, skuId } = await startWithSku(t);
  await setStock(5, 2);
  const refused = await admin.adjust(skuId, -4, 'Chuyển sang trưng bày');
  assert.deepEqual([refused.status, refused.body], [409, { code: 'BELOW_RESERVED' }]);
  assert.deepEqual(numbers(await admin.balance(skuId)), [5, 2, 3]);
  assert.equal((await events()).length, 0);
  assert.deepEqual(numbers((await admin.adjust(skuId, 2)).body.balance), [7, 2, 5]);
  const last = await admin.adjust(skuId, -5, 'Chuyển sang trưng bày');
  assert.deepEqual(numbers(last.body.balance), [2, 2, 0]);
  assert.deepEqual(
    (await events()).map(({ delta_hand, reason }) => [delta_hand, reason]),
    [
      [2, 'Nhập bổ sung'],
      [-5, 'Chuyển sang trưng bày'],
    ],
  );
});

test('AT-22, AT-33: a refused request changes nothing', options, async (t) => {
  const { admin, skuId } = await startWithSku(t);
  await setStock(5, 0);
  const path = `/inventory/${skuId}/adjustments`;
  const valid = { delta: 1, reason: 'Nhập' };
  for (const [body, expected] of [
    [
      { ...valid, reason: '' },
      { code: 'INVALID_INPUT', field: 'reason' },
    ],
    [
      { ...valid, reason: '   ' },
      { code: 'INVALID_INPUT', field: 'reason' },
    ],
    [
      { ...valid, delta: 0 },
      { code: 'INVALID_INPUT', field: 'delta' },
    ],
    [
      { ...valid, delta: 1.5 },
      { code: 'INVALID_INPUT', field: 'delta' },
    ],
    [
      { ...valid, delta: 1_000_000 },
      { code: 'INVALID_INPUT', field: 'delta' },
    ],
    [{ ...valid, skuId }, { code: 'BAD_REQUEST' }],
  ]) {
    const answer = await admin.send('POST', path, body);
    assert.deepEqual([answer.status, answer.body], [expected.field ? 422 : 400, expected]);
  }
  await addAccount(db, 'khach@example.com');
  const { access } = await admin.api.open('khach@example.com');
  const post = (options) => admin.api.call('POST', `/admin${path}`, { body: valid, ...options });
  assert.equal((await post({ token: access })).body.code, 'ADMIN_REQUIRED');
  assert.equal((await post()).status, 401);
  const foreign = await post({ token: admin.token, headers: { origin: 'https://evil.example' } });
  assert.equal(foreign.body.code, 'CSRF_REJECTED');
  assert.equal((await admin.adjust(skuId + 1, 1)).status, 404);
  assert.equal((await admin.adjust('abc', 1)).status, 400);
  assert.deepEqual(numbers(await admin.balance(skuId)), [5, 0, 5]);
  assert.equal((await events()).length, 0);
});

test('two admins take out the same goods: only one succeeds', options, async (t) => {
  const { admin, skuId } = await startWithSku(t);
  for (let round = 1; round <= 8; round += 1) {
    await setStock(5, 0);
    const answers = await Promise.all([admin.adjust(skuId, -3), admin.adjust(skuId, -3)]);
    assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409]);
    assert.deepEqual(numbers(await admin.balance(skuId)), [2, 0, 2]);
    assert.equal((await events()).length, round);
  }
});

// Waits until PostgreSQL reports that a session of this schema is blocked by a lock.
async function untilBlocked(client) {
  for (;;) {
    const { rows } = await client.query(
      `SELECT FROM pg_stat_activity WHERE pg_backend_pid() = ANY (pg_blocking_pids(pid))`,
    );
    if (rows.length > 0) return;
    await new Promise((resolve) => globalThis.setTimeout(resolve, 10));
  }
}

test(
  'a reservation made just before the change counts',
  { ...options, timeout: 20_000 },
  async (t) => {
    const { admin, skuId } = await startWithSku(t);
    await setStock(5, 0);
    const order = new pg.Client(db.url);
    await order.connect();
    try {
      await order.query('BEGIN');
      await order.query('UPDATE inventory SET reserved = 3');
      const pending = admin.adjust(skuId, -3);
      await untilBlocked(order);
      await order.query('COMMIT');
      assert.equal((await pending).body.code, 'BELOW_RESERVED');
    } finally {
      await order.end();
    }
    assert.deepEqual(numbers(await admin.balance(skuId)), [5, 3, 2]);
  },
);

test('NFR-04: no balance without its event', options, async (t) => {
  const { admin, skuId } = await startWithSku(t);
  await admin.adjust(skuId, 5);
  await db.query('ALTER TABLE stock_events ADD CONSTRAINT broken CHECK (id < 2)');
  try {
    const { status, body } = await admin.adjust(skuId, 2);
    assert.deepEqual([status, body], [503, { code: 'TEMPORARILY_UNAVAILABLE' }]);
  } finally {
    await db.query('ALTER TABLE stock_events DROP CONSTRAINT broken');
  }
  assert.deepEqual(numbers(await admin.balance(skuId)), [5, 0, 5]);
  assert.equal((await events()).length, 1);
});

test('the database keeps the history and the limits itself', options, async (t) => {
  const { admin, skuId } = await startWithSku(t);
  await admin.adjust(skuId, 5);
  await assert.rejects(db.query("UPDATE stock_events SET reason = 'x'"), /cannot be changed/);
  await assert.rejects(db.query('DELETE FROM stock_events'), /cannot be changed/);
  await assert.rejects(db.query('UPDATE inventory SET reserved = 6'), /inventory_balance_check/);
  for (const reason of [null, '  ']) {
    const insert = `INSERT INTO stock_events
      (sku_id, actor_id, kind, delta_hand, delta_held, reason, occurred_at)
      SELECT sku_id, actor_id, kind, delta_hand, delta_held, $1, now() FROM stock_events`;
    await assert.rejects(db.query(insert, [reason]), /stock_events_kind_check/);
  }
});
