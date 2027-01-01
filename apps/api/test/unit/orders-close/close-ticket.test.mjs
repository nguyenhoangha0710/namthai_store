import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CloseTicket } from '../../../dist/application/ordering/close-ticket.js';
import { parseRejection } from '../../../dist/application/ordering/presentation/ticket-input.js';
import { TicketNotFoundError } from '../../../dist/application/ordering/view-tickets.js';
import { MoveTicketGoods } from '../../../dist/modules/inventory/application/move-ticket-goods.js';
import { rejection } from '../../../dist/modules/orders/domain/ticket.js';
import { InvalidFieldError } from '../../../dist/shared/text.js';

// One ticket of customer 7 that holds two of SKU 41.
function desk() {
  const moves = [];
  let ticket = {
    status: 'PENDING',
    rejectionReason: null,
    lines: [{ skuId: 41, quantity: 2 }],
  };
  const isOwn = (ownerId) => ownerId === undefined || ownerId === 7;
  const tickets = {
    find: async (_id, ownerId) => (isOwn(ownerId) ? ticket : null),
    close: async (_id, { status, reason }, _actorId, ownerId) => {
      if (ticket.status !== 'PENDING' || !isOwn(ownerId)) return false;
      ticket = { ...ticket, status, rejectionReason: reason };
      return true;
    },
  };
  const goods = new MoveTicketGoods({
    lock: async () => new Map(),
    record: async ({ kind, actorId }, [{ deltaHand, deltaHeld }]) =>
      moves.push([kind, actorId, deltaHand, deltaHeld]),
  });
  return { moves, desk: new CloseTicket({ write: (work) => work({ tickets, goods }) }) };
}

const steps = {
  cancel: (to) => to.cancel(101, 7),
  confirm: (to) => to.confirm(101, 1),
  reject: (to) => to.reject(101, rejection('Hết hàng'), 1),
};
const outcomes = {
  cancel: ['CANCELLED', ['RELEASE', 7, 0, -2]],
  confirm: ['COMPLETED', ['FULFILL', 1, -2, -2]],
  reject: ['REJECTED', ['RELEASE', 1, 0, -2]],
};

test('AT-13 to AT-17: the first step decides and moves the goods once', async () => {
  for (const [first, [status, move]] of Object.entries(outcomes)) {
    const { desk: to, moves } = desk();
    for (const [step, run] of Object.entries(steps)) {
      await steps[first](to);
      if (step === first) assert.equal((await run(to)).status, status);
      else await assert.rejects(run(to), { status });
    }
    assert.deepEqual(moves, [move]);
  }
});

test('AT-15: a rejection keeps its first reason', async () => {
  const { desk: to } = desk();
  await steps.reject(to);
  await assert.rejects(to.reject(101, rejection('Lý do khác'), 1), { status: 'REJECTED' });
  assert.equal((await to.reject(101, rejection('  Hết hàng '), 1)).rejectionReason, 'Hết hàng');
});

test('AT-12: nobody cancels the ticket of somebody else', async () => {
  const { desk: to, moves } = desk();
  await assert.rejects(to.cancel(101, 8), TicketNotFoundError);
  assert.deepEqual(moves, []);
});

test('ORD-Q5: a reason is one line of 1 to 500 characters', () => {
  assert.equal(parseRejection({ reason: 'x'.repeat(500) }).reason.length, 500);
  for (const reason of [undefined, null, 5, '', '  ', 'a\nb', 'x'.repeat(501)]) {
    assert.throws(() => parseRejection({ reason }), new InvalidFieldError('reason'));
  }
});
