// Swiss German formatting: CHF with apostrophe thousands, dates like "4. Dez." or "Donnerstag, 4. Dezember".
import { TODAY } from '../data/seed';
import type { Range } from '../data/types';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_SHORT = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export function num(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '’');
}

export function chf(n: number): string {
  return `CHF ${num(n)}`;
}

export function chfRange(r: Range): string {
  return `CHF ${num(r.min)}–${num(r.max)}`;
}

/** Parses "2026-12-04" or "2026-12-04T10:00" as local time (no timezone shifts). */
export function parse(iso: string): Date {
  const [d, t] = iso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = (t ?? '00:00').split(':').map(Number);
  return new Date(y, m - 1, day, hh, mm);
}

export function dateShort(iso: string): string {
  const d = parse(iso);
  return `${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
}

export function dateLong(iso: string): string {
  const d = parse(iso);
  return `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function dateWeekday(iso: string): string {
  const d = parse(iso);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

export function time(iso: string): string {
  const d = parse(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function monthYear(iso: string): string {
  const d = parse(iso);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Whole days from TODAY to the date (negative = in the past). */
export function daysFromToday(iso: string): number {
  const a = parse(TODAY).getTime();
  const b = parse(iso.slice(0, 10)).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** "heute", "morgen", "in 3 Tagen", "seit 2 Tagen überfällig" … */
export function relDue(iso: string): string {
  const d = daysFromToday(iso);
  if (d === 0) return 'heute';
  if (d === 1) return 'morgen';
  if (d === -1) return 'seit gestern überfällig';
  if (d < 0) return `seit ${-d} Tagen überfällig`;
  if (d < 7) return `in ${d} Tagen`;
  if (d < 14) return 'nächste Woche';
  return dateShort(iso);
}

/** "vor 2 Tagen", "gestern", "heute" for past timestamps. */
export function relPast(iso: string): string {
  const d = -daysFromToday(iso);
  if (d <= 0) return `heute, ${time(iso)}`;
  if (d === 1) return 'gestern';
  if (d < 7) return `vor ${d} Tagen`;
  return dateShort(iso);
}

/** Greeting by the visitor's real clock (the dates stay on TODAY). */
export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5 || h >= 18) return 'Guten Abend';
  if (h < 11) return 'Guten Morgen';
  return 'Guten Tag';
}

export function plural(n: number, one: string, many: string): string {
  return `${num(n)} ${n === 1 ? one : many}`;
}
