import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { parsePage } from '../../../http/query-fields';
import { type Fields, IdPipe } from '../../../http/request-fields';
import type { Identity } from '../../../modules/identity/application/authenticate';
import { CurrentIdentity } from '../../../modules/identity/presentation/access.guard';
import { AdminGuard } from '../../../modules/identity/presentation/admin.guard';
import { AdjustStock } from '../adjust-stock';
import { ViewStock } from '../view-stock';
import { StockErrors } from './stock-errors';
import { parseAdjustment, parseSkuFilter } from './stock-input';
import { toAdjustment, toBalance, toBalancePage } from './stock-views';

@Controller('api/v1/admin/inventory')
@UseGuards(AdminGuard)
@UseInterceptors(StockErrors)
export class StockController {
  constructor(
    private readonly stock: ViewStock,
    private readonly adjustStock: AdjustStock,
  ) {}

  @Get()
  async list(@Query() query: Fields) {
    return toBalancePage(await this.stock.list(parseSkuFilter(query), parsePage(query)));
  }

  @Get(':skuId')
  async get(@Param('skuId', IdPipe) skuId: number) {
    return toBalance(await this.stock.get(skuId));
  }

  @Post(':skuId/adjustments')
  async adjust(
    @Param('skuId', IdPipe) skuId: number,
    @Body() body: unknown,
    @CurrentIdentity() { accountId }: Identity,
  ) {
    return toAdjustment(await this.adjustStock.execute(skuId, parseAdjustment(body), accountId));
  }
}
