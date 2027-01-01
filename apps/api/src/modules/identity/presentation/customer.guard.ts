import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { AuthorizeCustomer } from '../application/authorize-customer';
import { admit } from './access.guard';

// For every operation the contract marks with x-role CUSTOMER.
@Injectable()
export class CustomerGuard implements CanActivate {
  constructor(private readonly authorizeCustomer: AuthorizeCustomer) {}

  canActivate(context: ExecutionContext): Promise<boolean> {
    return admit(context, (token) => this.authorizeCustomer.execute(token));
  }
}
