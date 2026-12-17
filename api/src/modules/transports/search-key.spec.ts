import { describe, expect, it } from 'vitest';
import { searchKeys } from './search-key.js';

describe('searchKeys', () => {
  it.each([
    { name: 'accents and case folded', q: 'Carlos García', keys: ['carlos', 'garcia'] },
    { name: 'separators and padding dropped', q: ' VX-658-cs ', keys: ['vx658cs'] },
    { name: 'split on any white space', q: 'muller  SCHWABING', keys: ['muller', 'schwabing'] },
    { name: 'a word without a letter or digit dropped', q: '- %', keys: [] },
  ])('writes each word as search_text holds it: $name', ({ q, keys }) => {
    expect(searchKeys(q)).toEqual(keys);
  });
});
