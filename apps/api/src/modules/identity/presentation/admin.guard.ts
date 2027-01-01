import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { AuthorizeAdmin } from '../application/authorize-admin';
import { admit } from './access.guard';

// For every operation the contract marks with x-role ADMIN.
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly authorizeAdmin: AuthorizeAdmin) {}

  canActivate(context: ExecutionContext): Promise<boolean> {
    return admit(context, (token, request) =>
      this.authorizeAdmin.execute(token, {
        background: request.headers['x-nt-background'] === '1',
      }),
    );
  }
}
