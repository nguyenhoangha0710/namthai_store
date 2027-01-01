import type { NewCustomer } from '../../domain/account';

export interface AccountRepository {
  /**
   * Stores the account and returns its id once committed.
   * Throws EmailInUseError or AccountStorageUnavailableError.
   */
  add(customer: NewCustomer): Promise<number>;
}

export class EmailInUseError extends Error {}

export class AccountStorageUnavailableError extends Error {}
