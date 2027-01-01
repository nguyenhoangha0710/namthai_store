import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { BrowseShop } from '../browse-products';
import { ContractErrors } from './contract-errors';
import { parsePage, parsePublicFilter } from './product-query';
import { toPublicPage, toPublicProduct } from './product-views';
import { type Fields, IdPipe } from './request-fields';

@Controller('api/v1/products')
@UseInterceptors(ContractErrors)
export class ProductsController {
  constructor(private readonly shop: BrowseShop) {}

  @Get()
  async list(@Query() query: Fields) {
    return toPublicPage(await this.shop.list(parsePublicFilter(query), parsePage(query)));
  }

  @Get(':productId')
  async get(@Param('productId', IdPipe) productId: number) {
    return toPublicProduct(await this.shop.get(productId));
  }
}
