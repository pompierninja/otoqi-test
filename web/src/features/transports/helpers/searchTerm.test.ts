import { describe, expect, it } from 'vitest';
import { SEARCH_MAX_LENGTH } from '../transports.constants';
import { searchTerm } from './searchTerm';

describe('searchTerm', () => {
  it('trims a search', () => {
    expect(searchTerm(' garcia ')).toBe('garcia');
  });

  it('keeps a search of the longest length the API takes', () => {
    const longest = 'a'.repeat(SEARCH_MAX_LENGTH);

    expect(searchTerm(longest)).toBe(longest);
  });

  it.each([
    ['an empty text', ''],
    ['a blank text', '   '],
    ['a sign alone', '%'],
    ['a separator alone', '-'],
    ['a text longer than the API takes', 'a'.repeat(SEARCH_MAX_LENGTH + 1)],
    ['no text', null],
  ])('finds no search in %s', (_case, text) => {
    expect(searchTerm(text)).toBeUndefined();
  });
});
