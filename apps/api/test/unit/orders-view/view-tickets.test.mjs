import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseStatus } from '../../../dist/application/ordering/presentation/ticket-input.js';
import {
  toAdminTicket,
  toTicket,
} from '../../../dist/application/ordering/presentation/ticket-views.js';
import {
  TicketNotFoundError,
  ViewTickets,
} from '../../../dist/application/ordering/view-tickets.js';
import { InvalidFieldError } from '../../../dist/shared/text.js';

const ticket = {
  ticketId: 101,
  customerId: 7,
  requestKey: 'M1',
  status: 'PENDING',
  source: 'CART',
  createdAt: new Date('2026-01-02T03:00:00Z'),
  closedAt: null,
  totalVnd: 0,
  lines: [],
  rejectionReason: null,
};

function views() {
  const scope = {
    tickets: {
      find: async (id, ownerId = 7) => (id === 101 && ownerId === 7 ? ticket : null),
    },
    accounts: { findEmail: async (id) => `customer${id}@example.com` },
  };
  return new ViewTickets({ read: (work) => work(scope) });
}

test('AT-12, AT-78: a ticket of somebody else looks like none', async () => {
  const tickets = views();
  assert.equal(await tickets.getOwn(101, 7), ticket);
  await assert.rejects(tickets.getOwn(101, 8), TicketNotFoundError);
  await assert.rejects(tickets.getOwn(999, 7), TicketNotFoundError);
});

test('ORD-Q6: only the admin sees whose ticket it is', async () => {
  const own = toTicket(await views().getOwn(101, 7));
  const expected = {
    ticketId: 101,
    status: 'PENDING',
    purchaseSource: 'CART',
    createdAt: '2026-01-02T03:00:00.000Z',
    closedAt: null,
    totalVnd: 0,
    items: [],
    rejectionReason: null,
  };
  assert.deepEqual(own, expected);
  assert.deepEqual(toAdminTicket(await views().getAny(101)), {
    ...expected,
    customerId: 7,
    customerEmail: 'customer7@example.com',
  });
});

test('the queue shows pending tickets unless another status is asked', () => {
  assert.equal(parseStatus({}), 'PENDING');
  assert.equal(parseStatus({ status: 'REJECTED' }), 'REJECTED');
  for (const status of ['', 'pending', ['PENDING']]) {
    assert.throws(() => parseStatus({ status }), new InvalidFieldError('status'));
  }
});
