const TIME_ZONE = 'Asia/Ho_Chi_Minh';

const money = new Intl.NumberFormat('vi-VN');
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const day = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, dateStyle: 'short' });

export const formatNumber = (value: number): string => money.format(value);

export const formatVnd = (value: number): string => `${money.format(value)} ₫`;

/** 17:04, 01/01/2027 in Vietnam, whatever the device says. */
export function formatMoment(utc: string): string {
  const moment = new Date(utc);
  return `${clock.format(moment)}, ${day.format(moment)}`;
}

/** The Vietnamese calendar day as YYYY-MM-DD, moved by whole days. */
export function vietnamDay(now: Date, shiftDays = 0): string {
  return isoDay.format(new Date(now.getTime() + shiftDays * 86_400_000));
}

/** Reads "1.000.000 ₫" as 1000000. Gives undefined when there is no digit. */
export function parseVnd(text: string): number | undefined {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? undefined : Number(digits);
}

type Variant = { readonly color: string | null; readonly size: string | null };

/** "Trắng, size 41", "Đen" or "" for goods without variants. */
export function formatVariant({ color, size }: Variant): string {
  return [color, size === null ? null : `size ${size}`].filter(Boolean).join(', ');
}

type CodedVariant = Variant & { readonly code: string };

/** "Trắng, size 41. Mã G41" */
export function formatSku(sku: CodedVariant): string {
  return [formatVariant(sku), `Mã ${sku.code}`].filter(Boolean).join('. ');
}
