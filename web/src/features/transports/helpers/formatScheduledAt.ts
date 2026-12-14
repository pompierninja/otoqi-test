import { APP_LOCALE } from '../transports.constants';
import type { ScheduledAt } from '../types/scheduledAt';

// No timeZone option: the viewer's own zone, written with its abbreviation.
const dateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const timeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'short',
});

export function formatScheduledAt(iso: string): ScheduledAt {
  const instant = new Date(iso);
  return { date: dateFormatter.format(instant), time: timeFormatter.format(instant) };
}
