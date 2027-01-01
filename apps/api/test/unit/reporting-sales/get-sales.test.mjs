import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GetSales } from '../../../dist/modules/reporting/application/get-sales.js';
import { periodOf } from '../../../dist/modules/reporting/domain/report-days.js';
import { parseReportDays } from '../../../dist/modules/reporting/presentation/report-input.js';
import { InvalidFieldError } from '../../../dist/shared/text.js';

const period = (fromDate, toDate) => {
  const { from, before } = periodOf({ fromDate, toDate });
  return [from.toISOString(), before.toISOString()];
};

test('AT-60: a day runs from midnight to midnight in Vietnam', () => {
  assert.deepEqual(period('2026-01-02', '2026-01-02'), [
    '2026-01-01T17:00:00.000Z',
    '2026-01-02T17:00:00.000Z',
  ]);
  assert.deepEqual(period('2028-02-28', '2028-02-29'), [
    '2028-02-27T17:00:00.000Z',
    '2028-02-29T17:00:00.000Z',
  ]);
});

test('RPT-Q1, RPT-Q2: names the day that is wrong', () => {
  const good = '2027-01-31';
  const refused = [
    ['fromDate', undefined, good],
    ['toDate', good, undefined],
    ['fromDate', [good, good], good],
    ['toDate', good, '2027-01-30'],
  ];
  for (const wrong of ['', '2027-02-30', '2027-13-01', '2027-1-31', '31/01/2027', `${good}T00`]) {
    refused.push(['fromDate', wrong, good], ['toDate', good, wrong]);
  }
  for (const [field, fromDate, toDate] of refused) {
    assert.throws(() => parseReportDays({ fromDate, toDate }), new InvalidFieldError(field));
  }
  const days = { fromDate: '2028-02-29', toDate: '2028-02-29' };
  assert.deepEqual(parseReportDays({ ...days, utm_source: 'x' }), days);
});

test('asks Orders for the period and repeats the days', async () => {
  const asked = [];
  const totals = { ticketCount: 2, unitCount: 3, totalVnd: 1_020_000 };
  const tickets = { total: async (value) => (asked.push(value), totals) };
  const days = { fromDate: '2026-01-02', toDate: '2026-01-31' };
  assert.deepEqual(await new GetSales(tickets).execute(days), { ...days, ...totals });
  assert.deepEqual(asked, [periodOf(days)]);
});
