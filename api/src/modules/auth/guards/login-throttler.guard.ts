import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { normalizeEmail } from '../email.js';

// Behind a proxy, many people share one address: a budget per address and account means a client
// can only ever lock out the accounts it tries.
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(request: Request): Promise<string> {
    const address = await super.getTracker(request);
    // As JSON, no address and email can spell another pair's key.
    return JSON.stringify([address, emailOf(request)]);
  }
}

// Guards run before validation: the body is the client's JSON as sent, or nothing.
function emailOf(request: Request): string | undefined {
  const body: unknown = request.body;
  const email =
    typeof body === 'object' && body !== null && 'email' in body ? body.email : undefined;
  return typeof email === 'string' ? normalizeEmail(email) : undefined;
}
