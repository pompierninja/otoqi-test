import type { Country } from '../src/generated/prisma/enums.js';

export const BRIEF_DISTRIBUTION: Record<Country, number> = { FR: 72, DE: 59, ES: 57, IT: 42 };
export const BRIEF_TRANSPORT_COUNT = Object.values(BRIEF_DISTRIBUTION).reduce(
  (total, count) => total + count,
  0,
);
