import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PlaceOrder,
  RequestKeyReusedError,
} from '../../../dist/application/ordering/place-order.js';
import { MoveTicketGoods } from '../../../dist/modules/inventory/application/move-ticket-goods.js';
import { StockShortageError } from '../../../dist/modules/inventory/domain/ticket-movement.js';
import { purchase } from '../../../dist/modules/orders/domain/purchase.js';

const request = { customerId: 7, requestKey: 'M1' };
const line = (skuId, quantity = 1, expectedPrice = 500_000) => ({
  skuId,
  quantity,
  expectedPrice,
});

function shop({ existing = null, onHand = 5 } = {}) {
  const steps = [];
  const ledger = {
    lock: async (skuIds) => new Map(skuIds.map((id) => [id, { onHand, reserved: 1 }])),
    record: async ({ kind }, changes) => steps.push([kind, ...changes]),
  };
  const scope = {
    tickets: {
      findLocked: async () => existing,
      add: async (ticket) => (steps.push(['ticket', ticket]), 101),
    },
    offers: {
      lockOffers: async (skuIds) =>
        new Map(
          skuIds.map((skuId) => [
            skuId,
            {
              skuId,
              productId: 1,
              code: `G${skuId}`,
              name: 'Giày sân A',
              color: 'trắng',
              size: null,
              priceVnd: 500_000,
              sellable: true,
              imageRef: 'a.png',
            },
          ]),
        ),
    },
    goods: new MoveTicketGoods(ledger),
    cart: { execute: async (customerId, lines) => steps.push(['cart', customerId, lines.length]) },
  };
  return { steps, orders: new PlaceOrder({ write: (work) => work(scope) }) };
}

test('AT-43: stores what the customer saw, without the image', async () => {
  const { orders, steps } = shop();
  const order = await orders.execute(request, purchase('CART', [line(42), line(41, 2)]));
  assert.deepEqual(order, {
    ticketId: 101,
    status: 'PENDING',
    totalVnd: 1_500_000,
    created: true,
  });
  const kept = { name: 'Giày sân A', color: 'trắng', size: null, unitPriceVnd: 500_000 };
  assert.deepEqual(steps, [
    [
      'ticket',
      {
        ...request,
        source: 'CART',
        lines: [
          { skuId: 41, code: 'G41', quantity: 2, ...kept },
          { skuId: 42, code: 'G42', quantity: 1, ...kept },
        ],
      },
    ],
    [
      'RESERVE',
      { skuId: 41, deltaHand: 0, deltaHeld: 2 },
      { skuId: 42, deltaHand: 0, deltaHeld: 1 },
    ],
    ['cart', 7, 2],
  ]);
});

test('AT-62: buying now leaves the cart alone', async () => {
  const { orders, steps } = shop();
  await orders.execute(request, purchase('BUY_NOW', [line(41)]));
  assert.deepEqual(
    steps.map(([step]) => step),
    ['ticket', 'RESERVE'],
  );
});

test('ORD-Q2: names every SKU that is short, counting what is reserved', async () => {
  const { orders, steps } = shop({ onHand: 3 });
  const asked = purchase('CART', [line(1, 2), line(2, 3), line(3, 4)]);
  await assert.rejects(
    orders.execute(request, asked),
    (error) => error instanceof StockShortageError && String(error.skuIds) === '2,3',
  );
  assert.equal(steps.length, 1);
});

test('AT-44, AT-71: answers a repeated request from its ticket', async () => {
  const existing = {
    ticketId: 9,
    status: 'COMPLETED',
    source: 'CART',
    totalVnd: 400_000,
    lines: [
      { skuId: 41, quantity: 1, unitPriceVnd: 300_000 },
      { skuId: 42, quantity: 2, unitPriceVnd: 50_000 },
    ],
  };
  const { orders, steps } = shop({ existing });
  const first = line(41, 1, 300_000);
  const second = line(42, 2, 50_000);
  assert.deepEqual(await orders.execute(request, purchase('CART', [second, first])), {
    ticketId: 9,
    status: 'COMPLETED',
    totalVnd: 400_000,
    created: false,
  });
  const others = [
    purchase('BUY_NOW', [first]),
    purchase('CART', [first]),
    purchase('CART', [first, line(43, 2, 50_000)]),
    purchase('CART', [first, { ...second, quantity: 1 }]),
    purchase('CART', [first, { ...second, expectedPrice: 60_000 }]),
  ];
  for (const other of others) {
    await assert.rejects(orders.execute(request, other), RequestKeyReusedError);
  }
  assert.deepEqual(steps, []);
});
