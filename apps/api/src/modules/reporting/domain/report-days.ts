import { InvalidFieldError } from '../../../shared/text';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1_000;

/** Calendar days in Vietnam, written as 2027-01-31. Both days belong to the report. */
export type ReportDays = { readonly fromDate: string; readonly toDate: string };

export function reportDays(fromDate: string, toDate: string): ReportDays {
  if (!isDate(fromDate)) throw new InvalidFieldError('fromDate');
  if (!isDate(toDate) || toDate < fromDate) throw new InvalidFieldError('toDate');
  return { fromDate, toDate };
}

// Ends where the next day starts, so no moment falls between two days or counts twice.
export function periodOf({ fromDate, toDate }: ReportDays) {
  return {
    from: startOfDay(fromDate),
    before: new Date(startOfDay(toDate).getTime() + DAY_MS),
  };
}

// Vietnam keeps the same offset all year.
function startOfDay(date: string): Date {
  return new Date(`${date}T00:00:00+07:00`);
}

// JavaScript turns 2027-02-30 into a day in March, so the text has to survive the round trip.
function isDate(text: string): boolean {
  if (!DATE.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(text);
}
