import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { countQueries, line, startAdmin, startCustomer } from '../support.mjs';

const db = useTestSchema('orders_view');
const ids = ({ body }) => body.items.map(({ ticketId }) => ticketId);

async function startShop(t) {
  const admin = await startAdmin(t, db);
  const [g41, k] = await admin.stocked(
    [
      ['G41', 50, { color: 'trắng', size: '41' }],
      ['K', 50, { priceVnd: 20_000, size: undefined }],
    ],
    { name: 'Giày sân A' },
  );
  const nam = await startCustomer(db, admin.api);
  const lan = await startCustomer(db, admin.api, 'Lan@example.com');
  return { admin, g41, k, nam, lan };
}

test('AT-28, AT-43: keeps what was bought while the catalog changes', options, async (t) => {
  const { admin, g41, k, nam } = await startShop(t);
  await nam.checkOut([line(g41, 2), line(k, 1, 20_000)]);
  const before = await nam.ticket(1);
  assert.deepEqual(before, {
    ticketId: 1,
    status: 'PENDING',
    purchaseSource: 'CART',
    createdAt: before.createdAt,
    closedAt: null,
    totalVnd: 1_020_000,
    items: [
      {
        skuId: g41,
        code: 'G41',
        name: 'Giày sân A',
        color: 'trắng',
        size: '41',
        quantity: 2,
        unitPriceVnd: 500_000,
      },
      {
        skuId: k,
        code: 'K',
        name: 'Giày sân A',
        color: null,
        size: null,
        quantity: 1,
        unitPriceVnd: 20_000,
      },
    ],
    rejectionReason: null,
  });
  assert.ok(Math.abs(Date.now() - Date.parse(before.createdAt)) < 60_000);
  await admin.patchProduct(1, { name: 'Tên mới', images: [] });
  await admin.patchSku(g41, { code: 'G41B', color: 'đen', priceVnd: 550_000 });
  assert.deepEqual(await nam.ticket(1), before);
  const { body } = await admin.confirm(1);
  assert.deepEqual(await nam.ticket(1), {
    ...before,
    status: 'COMPLETED',
    closedAt: body.closedAt,
  });
});

test('AT-12, AT-22, AT-78: only the owner and the admin can look', options, async (t) => {
  const { admin, g41, nam, lan } = await startShop(t);
  await nam.buyNow(line(g41));
  for (const close of [() => {}, () => admin.confirm(1)]) {
    await close();
    for (const ticketId of [1, 999]) {
      const { status, body } = await lan.send('GET', `/${ticketId}`);
      assert.deepEqual([status, body], [404, { code: 'TICKET_NOT_FOUND' }]);
    }
    assert.deepEqual((await lan.send('GET', '')).body.items, []);
  }
  assert.equal((await nam.send('GET', '/abc')).status, 400);
  const { call } = admin.api;
  for (const path of ['/admin/tickets', '/admin/tickets/1']) {
    assert.equal((await call('GET', path)).status, 401);
    const asCustomer = await call('GET', path, { token: nam.session.access });
    assert.deepEqual([asCustomer.status, asCustomer.body.code], [403, 'ADMIN_REQUIRED']);
  }
  for (const path of ['/tickets', '/tickets/1']) {
    assert.equal((await call('GET', path)).status, 401);
    const asAdmin = await call('GET', path, { token: admin.token });
    assert.deepEqual([asAdmin.status, asAdmin.body.code], [403, 'CUSTOMER_REQUIRED']);
  }
  assert.equal((await admin.send('GET', '/tickets/999')).body.code, 'TICKET_NOT_FOUND');
});

test('ORD-Q6: the admin sees the current address of the customer', options, async (t) => {
  const { admin, g41, lan } = await startShop(t);
  await lan.buyNow(line(g41));
  const ticket = await admin.ticket(1);
  const { customerId, customerEmail, ...rest } = ticket;
  assert.deepEqual([customerId, customerEmail], [lan.accountId, 'Lan@example.com']);
  assert.deepEqual(rest, await lan.ticket(1));
  const [item] = (await admin.send('GET', '/tickets')).body.items;
  assert.equal('customerEmail' in item, false);
});

test('own tickets are newest first, the queue is oldest first', options, async (t) => {
  const { admin, g41, nam, lan } = await startShop(t);
  for (const customer of [nam, lan, nam, nam]) await customer.buyNow(line(g41));
  await admin.reject(3, 'Không liên lạc được');
  const own = await nam.send('GET', '?limit=2');
  assert.deepEqual([ids(own), own.body.page, own.body.limit, own.body.total], [[4, 3], 1, 2, 3]);
  assert.equal(own.headers.get('cache-control'), 'no-store');
  assert.deepEqual(Object.keys(own.body.items[0]), [
    'ticketId',
    'status',
    'purchaseSource',
    'createdAt',
    'closedAt',
    'totalVnd',
  ]);
  assert.deepEqual(ids(await nam.send('GET', '?limit=2&page=2')), [1]);
  const beyond = await nam.send('GET', '?page=9');
  assert.deepEqual([beyond.body.items, beyond.body.total], [[], 3]);

  const queue = (query) => admin.send('GET', `/tickets${query}`);
  assert.deepEqual(ids(await queue('')), [1, 2, 4]);
  assert.deepEqual(ids(await queue('?status=REJECTED')), [3]);
  assert.deepEqual(ids(await queue('?status=COMPLETED')), []);
  for (const [query, field] of [
    ['?status=OPEN', 'status'],
    ['?page=0', 'page'],
    ['?limit=101', 'limit'],
  ]) {
    const { status, body } = await queue(query);
    assert.deepEqual([status, body], [422, { code: 'INVALID_INPUT', field }]);
  }
});

test('the number of tickets does not change the number of queries', options, async (t) => {
  const { admin, g41, k, nam } = await startShop(t);
  const lists = [() => nam.send('GET', ''), () => admin.send('GET', '/tickets')];
  const count = async () => {
    const counts = [];
    for (const list of lists) counts.push(await countQueries(list));
    return counts;
  };
  await nam.buyNow(line(g41));
  const one = await count();
  for (let index = 0; index < 4; index += 1) await nam.checkOut([line(g41), line(k, 1, 20_000)]);
  assert.deepEqual(await count(), one);
});
