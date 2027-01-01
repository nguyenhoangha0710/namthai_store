import { badRequest } from '../../../http/api-error';
import {
  type Fields,
  readBody,
  readChoice,
  readId,
  readList,
  readNumber,
  readText,
} from '../../../http/request-fields';
import {
  type Purchase,
  purchase,
  PURCHASE_SOURCES,
  type PurchaseLine,
} from '../../../modules/orders/domain/purchase';
import {
  type Closing,
  rejection,
  TICKET_STATUSES,
  type TicketStatus,
} from '../../../modules/orders/domain/ticket';

// Visible ASCII without spaces, such as a UUID (ORD-Q1).
const REQUEST_KEY = /^[\x21-\x7e]{1,100}$/;

export function parseRequestKey(header: string | undefined): string {
  if (header === undefined || !REQUEST_KEY.test(header)) throw badRequest();
  return header;
}

export function parsePurchase(body: unknown): Purchase {
  const { purchaseSource, items } = readBody(body, ['purchaseSource', 'items']);
  const source = readChoice(purchaseSource, PURCHASE_SOURCES, 'purchaseSource');
  return purchase(source, readList(items, 'items').map(parseLine));
}

function parseLine(item: unknown, index: number): PurchaseLine {
  const { skuId, quantity, expectedPrice } = readBody(item, ['skuId', 'quantity', 'expectedPrice']);
  const at = `items[${index}]`;
  return {
    skuId: readId(skuId, `${at}.skuId`),
    quantity: readNumber(quantity, `${at}.quantity`),
    expectedPrice: readNumber(expectedPrice, `${at}.expectedPrice`),
  };
}

export function parseStatus({ status = 'PENDING' }: Fields): TicketStatus {
  return readChoice(status, TICKET_STATUSES, 'status');
}

export function parseRejection(body: unknown): Closing {
  return rejection(readText(readBody(body, ['reason']).reason, 'reason'));
}
