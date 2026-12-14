import { describe, expect, it } from 'vitest';
import { nextLink } from './next-link.js';

describe('nextLink', () => {
  it('links the same path and query with the next cursor', () => {
    expect(nextLink('/api/v1/transports?status=atRisk&limit=7', 'abc')).toBe(
      '</api/v1/transports?status=atRisk&limit=7&cursor=abc>; rel="next"',
    );
  });

  it('replaces the cursor the request carried', () => {
    expect(nextLink('/api/v1/transports?cursor=old&limit=7', 'new')).toBe(
      '</api/v1/transports?cursor=new&limit=7>; rel="next"',
    );
  });

  it('drops a host the request target named', () => {
    expect(nextLink('http://attacker.example/api/v1/transports?limit=7', 'abc')).toBe(
      '</api/v1/transports?limit=7&cursor=abc>; rel="next"',
    );
  });
});
