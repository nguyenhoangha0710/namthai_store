import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiError, unavailable } from '../../../http/api-error';
import {
  AccountStorageUnavailableError,
  EmailInUseError,
} from '../application/ports/account-repository';
import { RegisterCustomer, type RegisteredCustomer } from '../application/register-customer';
import { InvalidRegistrationError } from '../domain/account';
import { parseRegistrationInput } from './registration-input';
import { RegistrationRateLimitGuard } from './registration-rate-limit.guard';

@Controller('api/v1/accounts')
export class AccountsController {
  constructor(private readonly registerCustomer: RegisterCustomer) {}

  @Post()
  @UseGuards(RegistrationRateLimitGuard)
  async register(@Body() body: unknown): Promise<RegisteredCustomer> {
    const { email, password } = parseRegistrationInput(body);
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
  if (error instanceof AccountStorageUnavailableError) return unavailable();
  return error;
}
