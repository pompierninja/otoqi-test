import { argon2id, type HashOptions } from 'argon2';

// OWASP's minimum for argon2id: 19 MiB of memory (counted in KiB), 2 passes, 1 lane.
export const ARGON2_OPTIONS = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} satisfies HashOptions;
