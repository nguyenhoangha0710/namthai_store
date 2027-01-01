import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  Patch,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AdminGuard } from '../../../modules/identity/presentation/admin.guard';
import { ManageSkus } from '../manage-skus';
import { ContractErrors } from './contract-errors';
import { toAdminSku } from './product-views';
import { IdPipe } from './request-fields';
import { parseSkuChanges } from './sku-input';

@Controller('api/v1/admin/skus')
@UseGuards(AdminGuard)
@UseInterceptors(ContractErrors)
export class AdminSkusController {
  constructor(private readonly skus: ManageSkus) {}

  @Patch(':skuId')
  async update(@Param('skuId', IdPipe) skuId: number, @Body() body: unknown) {
    return toAdminSku(await this.skus.update(skuId, parseSkuChanges(body)));
  }

  @Delete(':skuId')
  @HttpCode(204)
  delete(@Param('skuId', IdPipe) skuId: number): Promise<void> {
    return this.skus.delete(skuId);
  }
}
