import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { line, startAdmin, startCustomer } from '../support.mjs';

const db = useTestSchema('orders_create');
const answer = async (pending) => {
  const { status, body } = await pending;
  return [status, body];
};
const conflict = (code, ...skuIds) => [409, { code, skuIds }];
const statuses = (answers) => answers.map(({ status }) => status).sort();

// G41 has 5, G42 has 1 and K has 8, as in the acceptance tests.
async function startShop(t) {
  const admin = await startAdmin(t, db);
  const [g41, g42, k] = await admin.stocked([
    ['G41', 5, { color: 'trắng' }],
    ['G42', 1],
    ['K', 8, { priceVnd: 20_000, size: undefined }],
  ]);
  const shop = { admin, g41, g42, k, nam: await startCustomer(db, admin.api) };
  return {
    ...shop,
    lan: await startCustomer(db, admin.api, 'lan@example.com'),
    // On hand and reserved.
    stock: async (skuId) => {
      const { onHand, reserved } = await admin.balance(skuId);
      return [onHand, reserved];
    },
  };
}

async function snapshot() {
  const tables = ['tickets', 'ticket_items', 'ticket_events', 'stock_events', 'cart_items'];
  const rows = tables.map((table) => db.query(`SELECT * FROM ${table} ORDER BY 1, 2`));
  return Promise.all([...rows, db.query('SELECT * FROM inventory ORDER BY 1')]);
}

const quantities = ({ items }) => items.map(({ code, quantity }) => [code, quantity]);

test('AT-07: reserves the chosen lines and takes them from the cart', options, async (t) => {
  const { nam, g41, k, stock } = await startShop(t);
  await nam.add(g41, 2);
  await nam.add(k);
  const { status, body, headers } = await nam.checkOut([line(k, 1, 20_000), line(g41, 2)], 'M1');
  assert.deepEqual([status, body], [201, { ticketId: 1, status: 'PENDING', totalVnd: 1_020_000 }]);
  assert.equal(headers.get('location'), '/api/v1/tickets/1');
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.deepEqual(
    [await stock(g41), await stock(k)],
    [
      [5, 2],
      [8, 1],
    ],
  );
  assert.deepEqual(await nam.cart(), { items: [], totalVnd: 0 });
  const [event] = await db.query('SELECT * FROM ticket_events');
  assert.deepEqual([event.kind, Number(event.actor_id)], ['CREATED', nam.accountId]);
  const moves = await db.query(
    `SELECT sku_id::int, ticket_id::int, actor_id::int, delta_hand, delta_held
     FROM stock_events WHERE kind = 'RESERVE' ORDER BY sku_id`,
  );
  const common = { ticket_id: 1, actor_id: nam.accountId, delta_hand: 0 };
  assert.deepEqual(moves, [
    { ...common, sku_id: g41, delta_held: 2 },
    { ...common, sku_id: k, delta_held: 1 },
  ]);
});

test('AT-08, AT-36, AT-57: one line that fails stops all of them', options, async (t) => {
  const { admin, nam, lan, g41, g42, k } = await startShop(t);
  await nam.add(g42);
  await nam.add(k);
  await nam.add(g41);
  await lan.buyNow(line(g42));
  await lan.buyNow(line(g41, 3));
  const before = await snapshot();
  const chosen = [line(g42), line(k, 1, 20_000), line(g41, 3)];
  assert.deepEqual(await answer(nam.checkOut(chosen)), conflict('INSUFFICIENT_STOCK', g41, g42));
  await admin.patchSku(g41, { status: 'STOPPED' });
  const draft = (await admin.sku(1, { code: 'NEW', size: 'new' })).skuId;
  const unsold = [...chosen, line(draft), line(999)];
  assert.deepEqual(
    await answer(nam.checkOut(unsold)),
    conflict('SKU_UNAVAILABLE', g41, draft, 999),
  );
  const after = await snapshot();
  assert.deepEqual(after.slice(0, 5), before.slice(0, 5));
  assert.deepEqual(quantities(await nam.cart()).length, 3);
});

test('AT-11, AT-34: asks again at every new price', options, async (t) => {
  const { admin, nam, g41, k, stock } = await startShop(t);
  await nam.add(g41, 2);
  await nam.add(k);
  const items = (price) => [line(g41, 2, price), line(k, 1, 20_000)];
  let agreed = 500_000;
  for (const currentPrice of [550_000, 480_000, 490_000]) {
    await admin.patchSku(g41, { priceVnd: currentPrice });
    assert.deepEqual(await answer(nam.checkOut(items(agreed), 'M1')), [
      409,
      {
        code: 'PRICE_CHANGED',
        changes: [{ skuId: g41, expectedPrice: agreed, currentPrice }],
        newTotalVnd: 2 * currentPrice + 20_000,
      },
    ]);
    agreed = currentPrice;
  }
  assert.deepEqual(await stock(g41), [5, 0]);
  assert.equal((await nam.cart()).items.length, 2);
  // A refused attempt did not use up its key.
  const { status, body } = await nam.checkOut(items(agreed), 'M1');
  assert.deepEqual([status, body.totalVnd], [201, 1_000_000]);
});

test(
  'AT-10, AT-44, AT-45, AT-46, AT-71: a repeated request changes nothing',
  options,
  async (t) => {
    const { admin, nam, g41, stock } = await startShop(t);
    await nam.add(g41);
    const first = await nam.checkOut([line(g41)], 'M1');
    await nam.add(g41);
    await admin.patchSku(g41, { priceVnd: 600_000 });
    const before = await snapshot();
    const again = await nam.checkOut([line(g41)], 'M1');
    assert.deepEqual([again.status, again.body], [200, first.body]);
    assert.equal(again.headers.get('location'), null);
    const reused = [409, { code: 'IDEMPOTENCY_CONFLICT' }];
    assert.deepEqual(await answer(nam.checkOut([line(g41, 2)], 'M1')), reused);
    assert.deepEqual(await answer(nam.checkOut([line(g41, 1, 600_000)], 'M1')), reused);
    assert.deepEqual(await answer(nam.buyNow(line(g41), 'M1')), reused);
    assert.deepEqual(await snapshot(), before);
    assert.equal((await nam.checkOut([line(g41, 1, 600_000)], 'M2')).body.ticketId, 2);
    assert.deepEqual(await stock(g41), [5, 2]);

    await admin.confirm(1);
    await admin.patchSku(g41, { status: 'STOPPED' });
    const late = await nam.checkOut([line(g41)], 'M1');
    assert.deepEqual(late.body, { ticketId: 1, status: 'COMPLETED', totalVnd: 500_000 });
  },
);

test('AT-39 to AT-42, AT-54 to AT-56: works on the latest cart', options, async (t) => {
  const { nam, g41, g42, k, stock } = await startShop(t);
  await nam.add(g41, 3);
  await nam.add(g42);
  // The phone chose one while the computer raised the line to three.
  await nam.checkOut([line(g41)], 'M1');
  await nam.checkOut([line(g41)], 'M1');
  assert.deepEqual(quantities(await nam.cart()), [
    ['G41', 2],
    ['G42', 1],
  ]);
  // The computer lowered the line, then removed another and added K.
  await nam.set(g41, 1);
  assert.equal((await nam.checkOut([line(g41, 2)])).status, 201);
  await nam.remove(g42);
  await nam.add(k);
  assert.equal((await nam.checkOut([line(g42)])).status, 201);
  assert.deepEqual(quantities(await nam.cart()), [['K', 1]]);
  assert.deepEqual(
    [await stock(g41), await stock(g42), await stock(k)],
    [
      [5, 3],
      [1, 1],
      [8, 0],
    ],
  );
});

test('AT-61, AT-62: buying now never touches a cart', options, async (t) => {
  const { nam, lan, g41, stock } = await startShop(t);
  assert.equal((await nam.buyNow(line(g41, 2))).body.totalVnd, 1_000_000);
  assert.equal((await db.query('SELECT FROM carts')).length, 0);
  await lan.add(g41, 3);
  await lan.buyNow(line(g41), 'M1');
  await lan.buyNow(line(g41), 'M1');
  assert.deepEqual(quantities(await lan.cart()), [['G41', 3]]);
  assert.deepEqual(await stock(g41), [5, 3]);
});

test('AT-27, AT-64, AT-65: refuses what is not a purchase', options, async (t) => {
  const { admin, nam, g41, g42 } = await startShop(t);
  const before = await snapshot();
  const invalid = (field) => [422, { code: 'INVALID_PURCHASE', field }];
  assert.deepEqual(await answer(nam.checkOut([])), invalid('items'));
  assert.deepEqual(
    await answer(nam.checkOut([line(g41), line(g41, 2)])),
    invalid('items[1].skuId'),
  );
  assert.deepEqual(await answer(nam.buyNow(line(g41, 0))), invalid('items[0].quantity'));
  const two = { purchaseSource: 'BUY_NOW', items: [line(g41), line(g42)] };
  const headers = { 'idempotency-key': 'M1' };
  assert.deepEqual(await answer(nam.send('POST', '', { body: two, headers })), invalid('items'));

  const body = { purchaseSource: 'BUY_NOW', items: [line(g41)] };
  const malformed = [400, { code: 'BAD_REQUEST' }];
  assert.deepEqual(await answer(nam.send('POST', '', { body })), malformed);
  const extra = { body: { ...body, customerId: 1 }, headers };
  assert.deepEqual(await answer(nam.send('POST', '', extra)), malformed);
  const guest = await admin.api.call('POST', '/tickets', { body, headers });
  assert.equal(guest.status, 401);
  assert.equal(guest.headers.get('cache-control'), 'no-store');
  const asAdmin = await admin.api.call('POST', '/tickets', { body, headers, token: admin.token });
  assert.deepEqual([asAdmin.status, asAdmin.body.code], [403, 'CUSTOMER_REQUIRED']);
  const foreign = { body, headers: { ...headers, origin: 'https://evil.example' } };
  assert.equal((await nam.send('POST', '', foreign)).body.code, 'CSRF_REJECTED');
  assert.deepEqual(await snapshot(), before);
});

test('AT-09, NFR-02: two customers want the last pair, 20 times', options, async (t) => {
  const { admin, nam, lan, g42, stock } = await startShop(t);
  for (let round = 0; round < 20; round += 1) {
    const both = await Promise.all([nam.buyNow(line(g42)), lan.buyNow(line(g42))]);
    assert.deepEqual(statuses(both), [201, 409]);
    assert.deepEqual(await stock(g42), [1, 1]);
    const { ticketId } = both.find(({ status }) => status === 201).body;
    await admin.reject(ticketId, 'Thử lại');
  }
});

test('AT-46, AT-70: copies that arrive together make one ticket', options, async (t) => {
  const { nam, lan, g41, g42, stock } = await startShop(t);
  for (let round = 0; round < 8; round += 1) {
    const key = `same-${round}`;
    const copies = await Promise.all([1, 2, 3].map(() => nam.buyNow(line(g42), key)));
    assert.deepEqual(statuses(copies), [200, 200, 201]);
    assert.equal(new Set(copies.map(({ body }) => body.ticketId)).size, 1);
    assert.deepEqual(await stock(g42), [1, 1]);
    await nam.cancel(copies[0].body.ticketId);
  }
  const [one, other] = await Promise.all([nam.buyNow(line(g41), 'M'), lan.buyNow(line(g41), 'M')]);
  assert.deepEqual([one.status, other.status], [201, 201]);
  assert.notEqual(one.body.ticketId, other.body.ticketId);
});

test('orders compete with each other and with the admin', options, async (t) => {
  const { admin, nam, lan, g41, k, stock } = await startShop(t);
  await admin.adjust(k, 92);
  for (let round = 0; round < 10; round += 1) {
    const price = 500_000 + (round % 2) * 50_000;
    const items = [line(g41, 1, 500_000), line(k, 1, 20_000)];
    const [one, other, patch, delivery] = await Promise.all([
      nam.checkOut(items),
      lan.checkOut(items.toReversed()),
      admin.patchSku(g41, { priceVnd: price }),
      admin.adjust(g41, 2),
      nam.add(g41),
    ]);
    assert.deepEqual([patch.status, delivery.status], [200, 201]);
    for (const { status, body } of [one, other]) {
      assert.ok(status === 201 || body.code === 'PRICE_CHANGED', JSON.stringify(body));
    }
    await admin.patchSku(g41, { priceVnd: 500_000 });
    for (const { status, body } of [one, other]) {
      if (status === 201) await admin.confirm(body.ticketId);
    }
  }
  assert.equal((await stock(g41))[1], 0);
  const [{ wrong }] = await db.query(
    `SELECT count(*)::int AS wrong FROM inventory i WHERE (on_hand, reserved) <>
       (SELECT sum(delta_hand), sum(delta_held) FROM stock_events e WHERE e.sku_id = i.sku_id)`,
  );
  assert.equal(wrong, 0);
});

test('a price change waits for an order that is being written', options, async (t) => {
  const { admin, nam, g41 } = await startShop(t);
  await db.query('BEGIN');
  await db.query('SELECT FROM inventory WHERE sku_id = $1 FOR UPDATE', [g41]);
  let order, patch;
  try {
    order = nam.buyNow(line(g41));
    await db.untilBlocked(1);
    patch = admin.patchSku(g41, { priceVnd: 600_000 });
    await db.untilBlocked(2);
  } finally {
    await db.query('COMMIT');
  }
  assert.deepEqual([(await order).status, (await patch).status], [201, 200]);
  assert.equal((await nam.ticket(1)).items[0].unitPriceVnd, 500_000);
});

test('AT-23, NFR-04: a failure at any write leaves nothing behind', options, async (t) => {
  const { nam, g41, k } = await startShop(t);
  await nam.add(g41, 2);
  await nam.add(k);
  const before = await snapshot();
  const breaks = [
    ['tickets', "status <> 'PENDING'"],
    ['ticket_events', "kind <> 'CREATED'"],
    ['ticket_items', `sku_id <> ${k}`],
    ['inventory', 'reserved < 1'],
    ['stock_events', `kind <> 'RESERVE' OR sku_id <> ${k}`],
    ['cart_items', `sku_id <> ${g41} OR qty > 1`],
  ];
  for (const [table, rule] of breaks) {
    await db.query(`ALTER TABLE ${table} ADD CONSTRAINT broken CHECK (${rule}) NOT VALID`);
    try {
      const failed = await nam.checkOut([line(g41), line(k, 1, 20_000)], 'M1');
      assert.deepEqual([failed.status, table], [503, table]);
    } finally {
      await db.query(`ALTER TABLE ${table} DROP CONSTRAINT broken`);
    }
    assert.deepEqual(await snapshot(), before);
  }
  assert.equal((await nam.checkOut([line(g41), line(k, 1, 20_000)], 'M1')).status, 201);
});
