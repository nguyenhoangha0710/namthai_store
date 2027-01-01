import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { rateLimited } from '../../../http/api-error';
import { SlidingWindowLimiter } from './sliding-window-limiter';

const MINUTE = 60_000;

// The socket address cannot be forged through X-Forwarded-For.
export function clientAddress({ socket }: IncomingMessage): string {
  return socket.remoteAddress ?? 'unknown';
}

abstract class AddressRateLimitGuard implements CanActivate {
  protected abstract readonly limiter: SlidingWindowLimiter;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<IncomingMessage>();
    if (!this.limiter.tryAcquire(clientAddress(request))) throw rateLimited();
    return true;
  }
}

@Injectable()
export class RegistrationRateLimitGuard extends AddressRateLimitGuard {
  protected readonly limiter = new SlidingWindowLimiter(5, 15 * MINUTE);
}

@Injectable()
export class RefreshRateLimitGuard extends AddressRateLimitGuard {
  protected readonly limiter = new SlidingWindowLimiter(30, MINUTE);
}
