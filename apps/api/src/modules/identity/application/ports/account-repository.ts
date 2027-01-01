import type { Account, NewAccount } from '../../domain/account';

export type AccountWithPassword = Account & { readonly passwordHash: string };

/** Every method throws ServiceUnavailableError when storage fails. */
export interface AccountRepository {
  /** Stores the account and returns its id once committed. Throws EmailInUseError. */
  add(account: NewAccount): Promise<number>;

  findByEmailKey(emailKey: string): Promise<AccountWithPassword | null>;

  hasAdmin(): Promise<boolean>;

  /**
   * Stores the admin unless one exists, even when two commands run at once.
   * Returns false when an admin already exists. Throws EmailInUseError.
   */
  addFirstAdmin(admin: NewAccount): Promise<boolean>;
}

export class EmailInUseError extends Error {}
