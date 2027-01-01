import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { catchError, type Observable, throwError } from 'rxjs';
import { ServiceUnavailableError } from '../shared/service-unavailable';
import { InvalidFieldError } from '../shared/text';
import { type ApiError, invalidInput, unavailable } from './api-error';

// Turns what the use cases throw into the answers of the contract.
export abstract class ContractErrors implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next
      .handle()
      .pipe(catchError((error: unknown) => throwError(() => this.translate(error) ?? error)));
  }

  /** The answer for an error that only this group of operations has. */
  protected abstract ownError(error: unknown): ApiError | undefined;

  protected invalidField(field: string): ApiError {
    return invalidInput(field);
  }

  private translate(error: unknown): ApiError | undefined {
    if (error instanceof InvalidFieldError) return this.invalidField(error.field);
    if (error instanceof ServiceUnavailableError) return unavailable();
    return this.ownError(error);
  }
}
