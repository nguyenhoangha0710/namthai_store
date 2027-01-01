import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { line, startAdmin, startCustomer } from '../support.mjs';

const db = useTestSchema('orders_close');
const answer = async (pending) => {
  const { status, body } = await pending;
  return [status, body];
};
const already = (status) => [409, { code: `TICKET_ALREADY_${status}`, status }];

async function startShop(t) {
  const admin = await startAdmin(t, db);
  const [g41, g42, k] = await admin.stocked([
    ['G41', 5],
    ['G42', 1],
    ['K', 8, { priceVnd: 20_000 }],
  ]);
  const nam = await startCustomer(db, admin.api);
  const stock = async (skuId) => {
    const { onHand, reserved } = await admin.balance(skuId);
    return [onHand, reserved];
  };
  return { admin, g41, g42, k, nam, stock };
}

const exits = () =>
  db.query(
    `SELECT kind, actor_id::int AS actor, delta_hand, delta_held FROM stock_events
     WHERE kind IN ('RELEASE', 'FULFILL') ORDER BY id`,
  );

test('AT-13, AT-14: a confirmation takes the goods out once', options, async (t) => {
  const { admin, nam, g41, stock } = await startShop(t);
  await nam.buyNow(line(g41, 2));
  assert.deepEqual(await stock(g41), [5, 2]);
  const answers = await Promise.all([admin.confirm(1), admin.confirm(1)]);
  const again = await admin.confirm(1);
  const { closedAt } = await nam.ticket(1);
  for (const { status, body } of [...answers, again]) {
    assert.deepEqual([status, body], [200, { ticketId: 1, status: 'COMPLETED', closedAt }]);
  }
  assert.ok(closedAt);
  assert.deepEqual(await stock(g41), [3, 0]);
  const [{ id }] = await db.query("SELECT id::int FROM accounts WHERE role = 'ADMIN'");
  assert.deepEqual(await exits(), [{ kind: 'FULFILL', actor: id, delta_hand: -2, delta_held: -2 }]);
  assert.deepEqual(await answer(nam.cancel(1)), already('COMPLETED'));
  assert.deepEqual(await answer(admin.reject(1, 'Muộn')), already('COMPLETED'));
});

test('AT-15, AT-47: only a rejection with a reason counts', options, async (t) => {
  const { admin, nam, g42, stock } = await startShop(t);
  await nam.buyNow(line(g42));
  const invalid = [422, { code: 'INVALID_INPUT', field: 'reason' }];
  assert.deepEqual(await answer(admin.reject(1)), invalid);
  assert.deepEqual(await answer(admin.reject(1, '  ')), invalid);
  assert.deepEqual(await stock(g42), [1, 1]);
  const rejected = await admin.reject(1, ' Không thể xử lý đơn ');
  const { closedAt, rejectionReason } = await nam.ticket(1);
  const reason = 'Không thể xử lý đơn';
  const body = { ticketId: 1, status: 'REJECTED', closedAt, reason };
  assert.deepEqual([rejected.status, rejected.body, rejectionReason], [200, body, reason]);
  assert.deepEqual(await answer(admin.reject(1, reason)), [200, body]);
  assert.deepEqual(await answer(admin.reject(1, 'Lý do khác')), already('REJECTED'));
  assert.deepEqual(await answer(admin.confirm(1)), already('REJECTED'));
  assert.deepEqual(await answer(nam.cancel(1)), already('REJECTED'));
  assert.deepEqual(await stock(g42), [1, 0]);
  assert.equal((await exits()).length, 1);
});

test('AT-12, AT-16, AT-35, AT-78: the owner cancels once', options, async (t) => {
  const { admin, nam, g42, stock } = await startShop(t);
  const lan = await startCustomer(db, admin.api, 'lan@example.com');
  await nam.add(g42);
  await nam.checkOut([line(g42)]);
  const missing = [404, { code: 'TICKET_NOT_FOUND' }];
  assert.deepEqual(await answer(lan.cancel(1)), missing);
  assert.deepEqual(await answer(lan.cancel(999)), missing);
  assert.deepEqual(await answer(admin.confirm(999)), missing);
  await admin.patchSku(g42, { status: 'STOPPED' });
  const first = await answer(nam.cancel(1));
  assert.equal(first[0], 200);
  assert.deepEqual(Object.keys(first[1]), ['ticketId', 'status', 'closedAt']);
  assert.deepEqual(await answer(nam.cancel(1)), first);
  assert.deepEqual(await answer(lan.cancel(1)), missing);
  assert.deepEqual(await answer(admin.confirm(1)), already('CANCELLED'));
  assert.deepEqual(await stock(g42), [1, 0]);
  assert.deepEqual((await nam.cart()).items, []);
  const sku = (await admin.read(1)).skus.find(({ skuId }) => skuId === g42);
  assert.equal(sku.status, 'STOPPED');
  const [exit, ...others] = await exits();
  const expected = { kind: 'RELEASE', actor: nam.accountId, delta_hand: 0, delta_held: -1 };
  assert.deepEqual([exit, others], [expected, []]);
});

test('AT-22: each step has its role and takes no extra body', options, async (t) => {
  const { admin, nam, g41, stock } = await startShop(t);
  await nam.buyNow(line(g41));
  const { call } = admin.api;
  const customer = { token: nam.session.access };
  for (const step of ['confirmations', 'rejections']) {
    const path = `/admin/tickets/1/${step}`;
    assert.equal((await call('POST', path)).status, 401);
    assert.equal((await call('POST', path, customer)).body.code, 'ADMIN_REQUIRED');
  }
  const asAdmin = await call('POST', '/tickets/1/cancellations', { token: admin.token });
  assert.equal(asAdmin.body.code, 'CUSTOMER_REQUIRED');
  const malformed = [400, { code: 'BAD_REQUEST' }];
  const body = {};
  assert.deepEqual(await answer(nam.send('POST', '/1/cancellations', { body })), malformed);
  assert.deepEqual(await answer(admin.send('POST', '/tickets/1/confirmations', body)), malformed);
  const extra = { reason: 'Hết hàng', status: 'REJECTED' };
  assert.deepEqual(await answer(admin.send('POST', '/tickets/1/rejections', extra)), malformed);
  assert.deepEqual(await stock(g41), [5, 1]);
});

test('AT-31: a ticket waits for days and keeps its goods', options, async (t) => {
  const { nam, g42, stock } = await startShop(t);
  await nam.buyNow(line(g42));
  await db.query('ALTER TABLE tickets DISABLE TRIGGER tickets_protect');
  try {
    await db.query("UPDATE tickets SET created_at = created_at - interval '48 hours'");
  } finally {
    await db.query('ALTER TABLE tickets ENABLE TRIGGER tickets_protect');
  }
  assert.equal((await nam.ticket(1)).status, 'PENDING');
  assert.deepEqual(await stock(g42), [1, 1]);
  assert.equal((await nam.cancel(1)).status, 200);
  assert.deepEqual(await stock(g42), [1, 0]);
});

test('AT-17, NFR-03: cancelling and confirming at once has one result', options, async (t) => {
  const { admin, nam, g41, stock } = await startShop(t);
  await admin.adjust(g41, 95);
  const steps = [() => nam.cancel(1), () => admin.confirm(1)];
  const winners = { CANCELLED: [100, 0], COMPLETED: [98, 0] };
  for (const [first, second] of [steps, steps.toReversed()]) {
    await db.query('TRUNCATE tickets, ticket_items, ticket_events, stock_events RESTART IDENTITY');
    await db.query('UPDATE inventory SET on_hand = 100, reserved = 0 WHERE sku_id = $1', [g41]);
    await nam.buyNow(line(g41, 2));
    // Both wait for the ticket, in this order.
    await db.query('BEGIN');
    await db.query('SELECT FROM tickets FOR UPDATE');
    const one = first();
    await db.untilBlocked(1);
    const other = second();
    await db.untilBlocked(2);
    await db.query('COMMIT');
    const { status } = (await one).body;
    assert.equal((await one).status, 200);
    assert.deepEqual(await answer(other), already(status));
    assert.deepEqual(await stock(g41), winners[status]);
    assert.equal((await exits()).length, 1);
  }
});

test('AT-23, AT-48: a failed confirmation leaves the ticket pending', options, async (t) => {
  const { admin, nam, g41, k, stock } = await startShop(t);
  await nam.checkOut([line(g41, 2), line(k, 1, 20_000)]);
  for (const [table, rule] of [
    ['ticket_events', "kind <> 'COMPLETED'"],
    ['inventory', `sku_id <> ${k} OR on_hand >= 8`],
    ['stock_events', `kind <> 'FULFILL' OR sku_id <> ${k}`],
  ]) {
    await db.query(`ALTER TABLE ${table} ADD CONSTRAINT broken CHECK (${rule})`);
    try {
      assert.deepEqual([(await admin.confirm(1)).status, table], [503, table]);
    } finally {
      await db.query(`ALTER TABLE ${table} DROP CONSTRAINT broken`);
    }
    assert.equal((await nam.ticket(1)).status, 'PENDING');
    assert.deepEqual(
      [await stock(g41), await stock(k)],
      [
        [5, 2],
        [8, 1],
      ],
    );
  }
  assert.equal((await nam.cancel(1)).status, 200);
  assert.deepEqual(await answer(admin.confirm(1)), already('CANCELLED'));
  assert.deepEqual(await stock(g41), [5, 0]);
});

test('the database itself keeps the history of a ticket', options, async (t) => {
  const { admin, nam, g41 } = await startShop(t);
  await nam.buyNow(line(g41));
  await admin.confirm(1);
  for (const sql of [
    "UPDATE tickets SET status = 'PENDING', closed_at = NULL",
    'DELETE FROM tickets',
    'UPDATE ticket_items SET qty = 2',
    'DELETE FROM ticket_items',
    'UPDATE ticket_events SET actor_id = 1',
    'DELETE FROM ticket_events',
    `INSERT INTO ticket_events (ticket_id, actor_id, kind, occurred_at)
     VALUES (1, 1, 'CANCELLED', now())`,
    `INSERT INTO stock_events (sku_id, ticket_id, actor_id, kind, delta_hand, delta_held, occurred_at)
     VALUES (${g41}, 1, 1, 'RELEASE', 0, -1, now())`,
  ]) {
    await assert.rejects(db.query(sql), sql);
  }
});
