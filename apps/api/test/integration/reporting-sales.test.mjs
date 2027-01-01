import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { line, startAdmin, startCustomer } from '../support.mjs';

const db = useTestSchema('reporting_sales');

async function startShop(t) {
  const admin = await startAdmin(t, db);
  const [g41, k] = await admin.stocked([
    ['G41', 50],
    ['K', 50, { priceVnd: 20_000 }],
  ]);
  const nam = await startCustomer(db, admin.api);
  const ask = (query) => admin.send('GET', `/reports/sales${query}`);
  // Tickets, units and money from one day up to another.
  const sales = async (fromDate, toDate = fromDate) => {
    const { status, body } = await ask(`?fromDate=${fromDate}&toDate=${toDate}`);
    assert.equal(status, 200);
    assert.deepEqual([body.fromDate, body.toDate], [fromDate, toDate]);
    return [body.ticketCount, body.unitCount, body.totalVnd];
  };
  return { admin, g41, k, nam, ask, sales };
}

// Moves tickets in time, which the shop itself cannot do.
async function rewrite(sql, values) {
  await db.query('ALTER TABLE tickets DISABLE TRIGGER tickets_protect');
  try {
    await db.query(sql, values);
  } finally {
    await db.query('ALTER TABLE tickets ENABLE TRIGGER tickets_protect');
  }
}

const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

test('AT-21, AT-30: counts the day of confirmation at the old price', options, async (t) => {
  const { admin, g41, k, nam, ask, sales } = await startShop(t);
  await nam.checkOut([line(g41, 2), line(k, 1, 20_000)]);
  await nam.buyNow(line(g41));
  await rewrite("UPDATE tickets SET created_at = '2026-01-01T08:00:00Z'");
  await admin.patchSku(g41, { priceVnd: 550_000 });
  const before = today();
  await admin.confirm(1);
  // Both days, in case midnight passed while this ran.
  assert.deepEqual(await sales(before, today()), [1, 3, 1_020_000]);
  assert.deepEqual(await sales('2026-01-01'), [0, 0, 0]);
  const empty = await ask('?fromDate=2030-01-01&toDate=2030-12-31');
  assert.equal(empty.headers.get('cache-control'), 'no-store');
  assert.deepEqual(empty.body, {
    fromDate: '2030-01-01',
    toDate: '2030-12-31',
    ticketCount: 0,
    unitCount: 0,
    totalVnd: 0,
  });
});

test('AT-60: both ends of a day in Vietnam', options, async (t) => {
  const { admin, g41, nam, sales } = await startShop(t);
  const times = [
    '2026-01-01T23:59:59.999999+07',
    '2026-01-02T00:00:00+07',
    '2026-01-02T23:59:59.999999+07',
    '2026-01-03T00:00:00+07',
  ];
  for (const [index, time] of times.entries()) {
    await nam.buyNow(line(g41));
    await admin.confirm(index + 1);
    await rewrite('UPDATE tickets SET created_at = $2, closed_at = $2 WHERE id = $1', [
      index + 1,
      time,
    ]);
  }
  assert.deepEqual(await sales('2026-01-02'), [2, 2, 1_000_000]);
  assert.deepEqual(await sales('2026-01-01', '2026-01-02'), [3, 3, 1_500_000]);
  assert.deepEqual(await sales('0000-01-01', '9999-12-31'), [4, 4, 2_000_000]);
});

test('AT-13, AT-14, AT-23: only a completed ticket counts, once', options, async (t) => {
  const { admin, g41, nam, sales } = await startShop(t);
  const all = () => sales('2020-01-01', '2100-01-01');
  for (let index = 0; index < 4; index += 1) await nam.buyNow(line(g41, 2));
  await nam.cancel(1);
  await admin.reject(2, 'Hết hàng');
  assert.deepEqual(await all(), [0, 0, 0]);
  await db.query("ALTER TABLE stock_events ADD CONSTRAINT broken CHECK (kind <> 'FULFILL')");
  try {
    assert.equal((await admin.confirm(3)).status, 503);
  } finally {
    await db.query('ALTER TABLE stock_events DROP CONSTRAINT broken');
  }
  assert.deepEqual(await all(), [0, 0, 0]);
  await Promise.all([admin.confirm(3), admin.confirm(3)]);
  await admin.confirm(3);
  assert.deepEqual(await all(), [1, 2, 1_000_000]);
});

test('AT-22: shows sales to an admin only and names a wrong day', options, async (t) => {
  const { admin, nam, ask } = await startShop(t);
  const path = '/admin/reports/sales?fromDate=2026-01-01&toDate=2026-01-02';
  assert.equal((await admin.api.call('GET', path)).status, 401);
  const asCustomer = await admin.api.call('GET', path, { token: nam.session.access });
  assert.deepEqual([asCustomer.status, asCustomer.body], [403, { code: 'ADMIN_REQUIRED' }]);
  for (const [query, field] of [
    ['', 'fromDate'],
    ['?fromDate=2026-01-02', 'toDate'],
    ['?fromDate=2026-02-30&toDate=2026-03-01', 'fromDate'],
    ['?fromDate=2026-01-02&toDate=2026-01-01', 'toDate'],
  ]) {
    const { status, body } = await ask(query);
    assert.deepEqual([status, body], [422, { code: 'INVALID_INPUT', field }]);
  }
});

test('AT-32: a thousand tickets with two lines each', options, async (t) => {
  const { g41, k, nam, sales } = await startShop(t);
  await db.query(
    `INSERT INTO tickets (customer_id, request_key, purchase_source, status, created_at, closed_at)
     SELECT $1, 'R' || n, 'CART', 'COMPLETED', '2026-01-02T03:00:00Z', '2026-01-02T04:00:00Z'
     FROM generate_series(1, 1000) AS n`,
    [nam.accountId],
  );
  await db.query(
    `INSERT INTO ticket_items
       (ticket_id, sku_id, qty, unit_price_vnd, code_at_sale, name_at_sale)
     SELECT t.id, sku.id, 1, sku.price, 'X', 'X' FROM tickets t,
       (VALUES ($1::bigint, 500000), ($2::bigint, 20000)) AS sku (id, price)`,
    [g41, k],
  );
  const times = [];
  for (let run = 0; run <= 100; run += 1) {
    const start = performance.now();
    assert.deepEqual(await sales('2026-01-02'), [1_000, 2_000, 520_000_000]);
    if (run > 0) times.push(performance.now() - start);
  }
  // Only for reference. NFR-06 sets no limit that could fail a build (RPT-Q4).
  times.sort((one, other) => one - other);
  t.diagnostic(
    `100 reports: 95 within ${times[94].toFixed(1)} ms, slowest ${times[99].toFixed(1)} ms`,
  );
});
