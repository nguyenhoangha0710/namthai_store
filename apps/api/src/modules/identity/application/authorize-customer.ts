import type { Authenticate, Identity } from './authenticate';

export class CustomerRequiredError extends Error {}

// Only customers have a cart and buy (BR-020). An admin uses a separate account for that.
export class AuthorizeCustomer {
  constructor(private readonly authenticate: Authenticate) {}

  async execute(accessToken: string): Promise<Identity> {
    const identity = await this.authenticate.execute(accessToken);
    if (identity.role !== 'CUSTOMER') throw new CustomerRequiredError();
    return identity;
  }
}
