import { describe, expect, it } from 'vitest';
import { ERROR_MESSAGES } from './error-messages.js';

describe('ERROR_MESSAGES.forbidden', () => {
  it("spells the brief's 403 message for the admin role", () => {
    expect(ERROR_MESSAGES.forbidden(['admin'])).toBe('Forbidden — admin role required');
  });

  it('names every role that would be allowed', () => {
    expect(ERROR_MESSAGES.forbidden(['admin', 'viewer'])).toBe(
      'Forbidden — admin or viewer role required',
    );
  });

  it('names no role when none would be allowed', () => {
    expect(ERROR_MESSAGES.forbidden([])).toBe('Forbidden');
  });
});
