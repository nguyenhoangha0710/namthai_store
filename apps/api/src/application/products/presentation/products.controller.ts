import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { parsePage } from '../../../http/query-fields';
import { type Fields, IdPipe } from '../../../http/request-fields';
import { BrowseShop } from '../browse-products';
import { ProductErrors } from './product-errors';
import { parsePublicFilter } from './product-query';
import { toPublicPage, toPublicProduct } from './product-views';

@Controller('api/v1/products')
@UseInterceptors(ProductErrors)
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
