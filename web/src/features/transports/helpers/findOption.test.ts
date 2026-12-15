import { describe, expect, it } from 'vitest';
import { TransportStatus } from '../types/transportStatus';
import { findOption } from './findOption';

const OPTIONS = Object.values(TransportStatus);
const NO_OPTION = '';

describe('findOption', () => {
  it('reads a select value back as the option it names', () => {
    expect(findOption(OPTIONS, TransportStatus.AtRisk)).toBe(TransportStatus.AtRisk);
  });

  it('finds none for a value no option has', () => {
    expect(findOption(OPTIONS, NO_OPTION)).toBeUndefined();
  });

  it('finds none for a missing value', () => {
    expect(findOption(OPTIONS, undefined)).toBeUndefined();
  });
});
