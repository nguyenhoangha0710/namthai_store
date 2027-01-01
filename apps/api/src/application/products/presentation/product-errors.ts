import { Injectable } from '@nestjs/common';
import { type ApiError, conflict, notFound } from '../../../http/api-error';
import { ContractErrors } from '../../../http/contract-errors';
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
import { StockInUseError } from '../../../modules/inventory/application/ports/stock';

@Injectable()
export class ProductErrors extends ContractErrors {
  protected ownError(error: unknown): ApiError | undefined {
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
    return undefined;
  }
}
