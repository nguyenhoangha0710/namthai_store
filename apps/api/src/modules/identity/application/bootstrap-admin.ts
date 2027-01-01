import { assertValidRegistration, createAccount } from '../domain/account';
import type { AccountRepository } from './ports/account-repository';
import type { PasswordHasher } from './ports/password-hasher';

export class BootstrapAdmin {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  // The existing admin is checked first, so a later run needs no credentials.
  async execute(email = '', password = ''): Promise<'created' | 'skipped'> {
    if (await this.accounts.hasAdmin()) return 'skipped';
    assertValidRegistration(email, password);
    const admin = createAccount(email, await this.hasher.hash(password), 'ADMIN');
    return (await this.accounts.addFirstAdmin(admin)) ? 'created' : 'skipped';
  }
}
