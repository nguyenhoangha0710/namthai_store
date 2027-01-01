import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { rateLimited } from '../../../http/api-error';
import { SlidingWindowLimiter } from './sliding-window-limiter';

const REGISTRATIONS_PER_IP = 5;
const WINDOW_MS = 15 * 60_000;

@Injectable()
export class RegistrationRateLimitGuard implements CanActivate {
  private readonly limiter = new SlidingWindowLimiter(REGISTRATIONS_PER_IP, WINDOW_MS);

  canActivate(context: ExecutionContext): boolean {
    // The socket address cannot be forged through X-Forwarded-For.
    const { socket } = context.switchToHttp().getRequest<IncomingMessage>();
    if (!this.limiter.tryAcquire(socket.remoteAddress ?? 'unknown')) throw rateLimited();
    return true;
  }
}
