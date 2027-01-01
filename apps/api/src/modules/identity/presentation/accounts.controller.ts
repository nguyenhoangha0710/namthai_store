import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiError, unavailable } from '../../../http/api-error';
import { EmailInUseError } from '../application/ports/account-repository';
import { ServiceUnavailableError } from '../application/ports/service-unavailable';
import { RegisterCustomer, type RegisteredCustomer } from '../application/register-customer';
import { InvalidRegistrationError } from '../domain/account';
import { parseCredentialsInput } from './credentials-input';
import { RegistrationRateLimitGuard } from './rate-limit.guards';

@Controller('api/v1/accounts')
export class AccountsController {
  constructor(private readonly registerCustomer: RegisterCustomer) {}

  @Post()
  @UseGuards(RegistrationRateLimitGuard)
  async register(@Body() body: unknown): Promise<RegisteredCustomer> {
    const { email, password } = parseCredentialsInput(body);
    try {
      return await this.registerCustomer.execute(email, password);
    } catch (error) {
      throw toApiError(error);
    }
  }
}

function toApiError(error: unknown): unknown {
  if (error instanceof InvalidRegistrationError) {
    return new ApiError(422, { code: 'INVALID_INPUT', field: error.field });
  }
  if (error instanceof EmailInUseError) return new ApiError(409, { code: 'EMAIL_IN_USE' });
  if (error instanceof ServiceUnavailableError) return unavailable();
  return error;
}
