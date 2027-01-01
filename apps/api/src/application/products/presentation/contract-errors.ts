import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { catchError, type Observable, throwError } from 'rxjs';
import { conflict, invalidInput, notFound, unavailable } from '../../../http/api-error';
import {
  CatalogReferencedError,
  SkuCodeTakenError,
  VariantExistsError,
} from '../../../modules/catalog/application/ports/product-store';
import {
  CatalogNotFoundError,
  NotUnusedDraftError,
} from '../../../modules/catalog/application/product-editor';
import {
  InvalidCatalogStateError,
  ProductRequiresActiveSkuError,
} from '../../../modules/catalog/domain/sale-status';
import { InvalidFieldError } from '../../../modules/catalog/domain/text';
import { StockInUseError } from '../../../modules/inventory/application/ports/stock';
import { ServiceUnavailableError } from '../../../shared/service-unavailable';

// Turns what the use cases throw into the answers of the contract.
@Injectable()
export class ContractErrors implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next
      .handle()
      .pipe(catchError((error: unknown) => throwError(() => toContractError(error))));
  }
}

function toContractError(error: unknown): unknown {
  if (error instanceof InvalidFieldError) return invalidInput(error.field);
  if (error instanceof CatalogNotFoundError) return notFound();
  if (error instanceof InvalidCatalogStateError) return conflict('INVALID_CATALOG_STATE');
  if (error instanceof ProductRequiresActiveSkuError)
    return conflict('PRODUCT_REQUIRES_ACTIVE_SKU');
  if (error instanceof SkuCodeTakenError) return conflict('SKU_CODE_TAKEN');
  if (error instanceof VariantExistsError) return conflict('VARIANT_EXISTS');
  if (
    error instanceof NotUnusedDraftError ||
    error instanceof CatalogReferencedError ||
    error instanceof StockInUseError
  ) {
    return conflict('NOT_UNUSED_DRAFT');
  }
  if (error instanceof ServiceUnavailableError) return unavailable();
  return error;
}
