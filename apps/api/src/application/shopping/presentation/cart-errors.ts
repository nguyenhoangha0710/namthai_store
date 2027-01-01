import { Injectable } from '@nestjs/common';
import { type ApiError, notFound, skuConflict } from '../../../http/api-error';
import { ContractErrors } from '../../../http/contract-errors';
import { CartLineNotFoundError } from '../../../modules/cart/application/edit-cart';
import {
  InsufficientStockError,
  SkuUnavailableError,
} from '../../../modules/cart/domain/cart-line';

@Injectable()
export class CartErrors extends ContractErrors {
  protected ownError(error: unknown): ApiError | undefined {
    if (error instanceof CartLineNotFoundError) return notFound();
    if (error instanceof SkuUnavailableError) return skuConflict('SKU_UNAVAILABLE', [error.skuId]);
    if (error instanceof InsufficientStockError)
      return skuConflict('INSUFFICIENT_STOCK', [error.skuId]);
    return undefined;
  }
}
