import { Injectable } from '@nestjs/common';
import { ApiError, conflict, skuConflict } from '../../../http/api-error';
import { ContractErrors } from '../../../http/contract-errors';
import { StockShortageError } from '../../../modules/inventory/domain/ticket-movement';
import { PriceChangedError, SkusUnavailableError } from '../../../modules/orders/domain/purchase';
import { TicketAlreadyClosedError } from '../close-ticket';
import { RequestKeyReusedError } from '../place-order';
import { TicketNotFoundError } from '../view-tickets';

@Injectable()
export class TicketErrors extends ContractErrors {
  protected ownError(error: unknown): ApiError | undefined {
    if (error instanceof TicketNotFoundError)
      return new ApiError(404, { code: 'TICKET_NOT_FOUND' });
    if (error instanceof TicketAlreadyClosedError) {
      const { status } = error;
      return new ApiError(409, { code: `TICKET_ALREADY_${status}`, status });
    }
    return undefined;
  }
}

// A purchase has its own code for a wrong field.
@Injectable()
export class PurchaseErrors extends ContractErrors {
  protected override invalidField(field: string): ApiError {
    return new ApiError(422, { code: 'INVALID_PURCHASE', field });
  }

  protected ownError(error: unknown): ApiError | undefined {
    if (error instanceof RequestKeyReusedError) return conflict('IDEMPOTENCY_CONFLICT');
    if (error instanceof SkusUnavailableError) return skuConflict('SKU_UNAVAILABLE', error.skuIds);
    if (error instanceof StockShortageError) return skuConflict('INSUFFICIENT_STOCK', error.skuIds);
    if (error instanceof PriceChangedError) {
      const { changes, newTotalVnd } = error;
      return new ApiError(409, { code: 'PRICE_CHANGED', changes, newTotalVnd });
    }
    return undefined;
  }
}
