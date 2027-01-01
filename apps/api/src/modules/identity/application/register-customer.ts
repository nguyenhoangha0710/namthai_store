import { assertValidRegistration, createCustomer } from '../domain/account';
import type { AccountRepository } from './ports/account-repository';
import type { PasswordHasher } from './ports/password-hasher';

export type RegisteredCustomer = {
  readonly accountId: number;
  readonly email: string;
  readonly role: 'CUSTOMER';
};

export class RegisterCustomer {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(email: string, password: string): Promise<RegisteredCustomer> {
    assertValidRegistration(email, password);
    const customer = createCustomer(email, await this.hasher.hash(password));
    const accountId = await this.accounts.add(customer);
    return { accountId, email: customer.email, role: customer.role };
  }
}
