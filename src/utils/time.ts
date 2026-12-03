import type { TimestampLike } from '@/types/models';

const timeFormatter = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatTime(value?: TimestampLike | null): string {
  return value ? timeFormatter.format(value.toMillis()) : '—';
}

export function formatDateTime(value?: TimestampLike | null): string {
  return value ? dateTimeFormatter.format(value.toMillis()) : '—';
}

/** "3 min ago" style age for staff queues. */
export function minutesSince(value: TimestampLike | null | undefined, now: number): number {
  return value ? Math.max(0, Math.floor((now - value.toMillis()) / 60000)) : 0;
}

/** Local-day bounds [start, end) for date-range reports. `day` is "YYYY-MM-DD". */
export function dayBounds(day: string): { start: Date; end: Date } {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const start = new Date(year, month - 1, date);
  const end = new Date(year, month - 1, date + 1);
  return { start, end };
}

export function todayKey(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
