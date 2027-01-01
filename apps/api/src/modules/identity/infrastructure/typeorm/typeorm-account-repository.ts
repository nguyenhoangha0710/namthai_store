import { Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import type { Database } from '../../../../database/database';
import {
  AccountStorageUnavailableError,
  EmailInUseError,
  type AccountRepository,
} from '../../application/ports/account-repository';
import type { NewCustomer } from '../../domain/account';
import { AccountEntity } from './account.entity';

const UNIQUE_VIOLATION = '23505';
const EMAIL_CONSTRAINT = 'accounts_email_key_unique';

export class TypeOrmAccountRepository implements AccountRepository {
  private readonly logger = new Logger(TypeOrmAccountRepository.name);

  constructor(private readonly database: Database) {}

  async add(customer: NewCustomer): Promise<number> {
    try {
      const source = await this.database.connect();
      const result = await source.getRepository(AccountEntity).insert({ ...customer });
      return Number(result.identifiers[0]?.id);
    } catch (error) {
      const { code, constraint } = describe(error);
      if (code === UNIQUE_VIOLATION && constraint === EMAIL_CONSTRAINT) throw new EmailInUseError();
      // A failed query carries the email and hash, so log only its code.
      const reason = error instanceof QueryFailedError ? code : String(error);
      this.logger.error(`Account storage failed (${reason})`);
      throw new AccountStorageUnavailableError();
    }
  }
}

function describe(error: unknown): { code?: string; constraint?: string } {
  const source: unknown = error instanceof QueryFailedError ? error.driverError : error;
  return typeof source === 'object' && source !== null ? source : {};
}
