import { describe, expect, it } from 'vitest';
import { initials } from './initials';

describe('initials', () => {
  it.each([
    ['Pierre Martin', 'PM'],
    ['admin', 'A'],
    ['María José López', 'ML'],
    ['  Emma   Durand ', 'ED'],
    ['émile zola', 'ÉZ'],
  ])('writes "%s" as %s', (name, letters) => {
    expect(initials(name)).toBe(letters);
  });
});
