import { Injectable } from '@nestjs/common';
import { type ApiError, conflict, notFound } from '../../../http/api-error';
import { ContractErrors } from '../../../http/contract-errors';
import { StockNotFoundError } from '../../../modules/inventory/application/adjust-inventory';
import { BelowReservedError } from '../../../modules/inventory/domain/balance';

@Injectable()
export class StockErrors extends ContractErrors {
  protected ownError(error: unknown): ApiError | undefined {
    if (error instanceof StockNotFoundError) return notFound();
    if (error instanceof BelowReservedError) return conflict('BELOW_RESERVED');
    return undefined;
  }
}
