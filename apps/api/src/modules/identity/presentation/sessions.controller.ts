import {
  Body,
  Controller,
  Delete,
  Header,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ApiError, unauthenticated, unavailable } from '../../../http/api-error';
import { InvalidCredentialsError, LogIn } from '../application/log-in';
import { LogOut } from '../application/log-out';
import type { IssuedLogin } from '../application/login-issuer';
import { ServiceUnavailableError } from '../application/ports/service-unavailable';
import { RefreshSession } from '../application/refresh-session';
import { SessionRejectedError } from '../application/session-rejected';
import { isValidEmail, toEmailKey } from '../domain/account';
import { parseCredentialsInput } from './credentials-input';
import { LoginAttempts } from './login-attempts';
import { clientAddress, RefreshRateLimitGuard } from './rate-limit.guards';
import { CLEARED_REFRESH_COOKIE, readRefreshCookie, refreshCookie } from './refresh-cookie';

@Controller('api/v1/sessions')
export class SessionsController {
  constructor(
    private readonly logIn: LogIn,
    private readonly refreshSession: RefreshSession,
    private readonly logOut: LogOut,
    private readonly attempts: LoginAttempts,
  ) {}

  @Post()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async login(
    @Body() body: unknown,
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const { email, password } = parseCredentialsInput(body);
    if (!isValidEmail(email)) throw invalidInput('email');
    if (password === '') throw invalidInput('password');
    const login = await this.attempts
      .run(clientAddress(request), toEmailKey(email), () =>
        this.logIn.execute(email, password, readRefreshCookie(request)),
      )
      .catch(rethrowAsApiError);
    return send(login, response);
  }

  @Post('refresh')
  @HttpCode(200)
  @UseGuards(RefreshRateLimitGuard)
  @Header('Cache-Control', 'no-store')
  async refresh(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const login = await this.refreshSession
      .execute(readRefreshCookie(request))
      .catch(rethrowAsApiError);
    return send(login, response);
  }

  @Delete('current')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<void> {
    await this.logOut.execute(readRefreshCookie(request)).catch(rethrowAsApiError);
    response.setHeader('Set-Cookie', CLEARED_REFRESH_COOKIE);
  }
}

// The refresh token leaves only through the cookie, never in the JSON.
function send(login: IssuedLogin, response: ServerResponse) {
  response.setHeader('Set-Cookie', refreshCookie(login));
  const { account, accessToken, accessExpiresAt, sessionExpiresAt } = login;
  return { account, accessToken, tokenType: 'Bearer', accessExpiresAt, sessionExpiresAt };
}

const invalidInput = (field: string) => new ApiError(422, { code: 'INVALID_INPUT', field });

function rethrowAsApiError(error: unknown): never {
  if (error instanceof InvalidCredentialsError || error instanceof SessionRejectedError) {
    throw unauthenticated('Session');
  }
  if (error instanceof ServiceUnavailableError) throw unavailable();
  throw error;
}
