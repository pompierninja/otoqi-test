import { describe, expect, it } from 'vitest';
import { formatScheduledAt } from './formatScheduledAt';

// The test run is pinned to Europe/Paris (vite.config.ts), whatever the machine's zone.
describe('formatScheduledAt', () => {
  it.each([
    ['2025-05-18T08:00:00.000Z', '18 May 2025', '10:00', 'CEST'],
    ['2025-01-18T08:00:00.000Z', '18 Jan 2025', '09:00', 'CET'],
  ])(
    "formats a UTC instant in the viewer's zone with its abbreviation (%s)",
    (iso, date, time, zone) => {
      const formatted = formatScheduledAt(iso);

      expect(formatted).toContain(date);
      expect(formatted).toContain(time);
      expect(formatted).toContain(zone);
    },
  );
});
