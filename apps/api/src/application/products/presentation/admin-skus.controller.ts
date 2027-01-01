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
import { IdPipe } from '../../../http/request-fields';
import { AdminGuard } from '../../../modules/identity/presentation/admin.guard';
import { ManageSkus } from '../manage-skus';
import { ProductErrors } from './product-errors';
import { toAdminSku } from './product-views';
import { parseSkuChanges } from './sku-input';

@Controller('api/v1/admin/skus')
@UseGuards(AdminGuard)
@UseInterceptors(ProductErrors)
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
