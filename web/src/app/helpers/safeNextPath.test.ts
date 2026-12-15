import { describe, expect, it } from 'vitest';
import { AppPath } from '../app.constants';
import { safeNextPath } from './safeNextPath';

const ORIGIN = 'https://otoqi-test.netlify.app';
const LIST_VIEW = '/transports?country=FR&sort=driver_name';

describe('safeNextPath', () => {
  it('keeps a path of the app, its query included', () => {
    expect(safeNextPath(LIST_VIEW, ORIGIN)).toBe(LIST_VIEW);
  });

  it.each([
    ['no next', null],
    ['an empty next', ''],
    ['a relative path', 'transports'],
    ['a protocol-relative address', '//evil.com'],
    ['a backslash after the slash', '/\\evil.com'],
    ['an absolute address', 'https://evil.com'],
    ['a script', 'javascript:alert(1)'],
    // The URL parser drops the tab, and the address becomes //evil.com.
    ['a path the URL parser reads as another host', '/\t/evil.com'],
  ])('falls back to home for %s', (_case, next) => {
    expect(safeNextPath(next, ORIGIN)).toBe(AppPath.Home);
  });
});
