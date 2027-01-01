import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import {
  adminRequired,
  customerRequired,
  unauthenticated,
  unavailable,
} from '../../../http/api-error';
import { Authenticate, type Identity } from '../application/authenticate';
import { ServiceUnavailableError } from '../../../shared/service-unavailable';
import { AdminRequiredError } from '../application/authorize-admin';
import { CustomerRequiredError } from '../application/authorize-customer';
import { SessionRejectedError } from '../application/session-rejected';

const BEARER = /^Bearer +([A-Za-z0-9._~+/-]+=*)$/i;

type AuthenticatedRequest = IncomingMessage & { identity?: Identity };

// Other modules protect their routes with this guard and read the caller through CurrentIdentity.
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly authenticate: Authenticate) {}

  canActivate(context: ExecutionContext): Promise<boolean> {
    return admit(context, (token) => this.authenticate.execute(token));
  }
}

// Reads the bearer token, lets identify judge it and keeps the identity for CurrentIdentity.
export async function admit(
  context: ExecutionContext,
  identify: (accessToken: string, request: IncomingMessage) => Promise<Identity>,
): Promise<true> {
  const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
  const token = BEARER.exec(request.headers.authorization ?? '')?.[1];
  if (!token) throw unauthenticated('Bearer');
  try {
    request.identity = await identify(token, request);
    return true;
  } catch (error) {
    if (error instanceof SessionRejectedError) throw unauthenticated('Bearer');
    if (error instanceof AdminRequiredError) throw adminRequired();
    if (error instanceof CustomerRequiredError) throw customerRequired();
    if (error instanceof ServiceUnavailableError) throw unavailable();
    throw error;
  }
}

export const CurrentIdentity = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const { identity } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!identity) throw new Error('CurrentIdentity needs AccessGuard on the route');
  return identity;
});
