import { APP_LOCALE } from '../transports.constants';

// No timeZone option: the viewer's own zone, written with its abbreviation.
const formatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'short',
});

export function formatScheduledAt(iso: string): string {
  return formatter.format(new Date(iso));
}
