import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { parsePage } from '../../../http/query-fields';
import { type Fields, IdPipe } from '../../../http/request-fields';
import { AdminGuard } from '../../../modules/identity/presentation/admin.guard';
import { BrowseCatalog } from '../browse-products';
import { ManageProducts } from '../manage-products';
import { ManageSkus } from '../manage-skus';
import { ProductErrors } from './product-errors';
import { parseNewProduct, parseProductChanges } from './product-input';
import { parseAdminFilter } from './product-query';
import { toAdminPage, toAdminProduct, toAdminSku } from './product-views';
import { parseNewSku } from './sku-input';

@Controller('api/v1/admin/products')
@UseGuards(AdminGuard)
@UseInterceptors(ProductErrors)
export class AdminProductsController {
  constructor(
    private readonly catalog: BrowseCatalog,
    private readonly products: ManageProducts,
    private readonly skus: ManageSkus,
  ) {}

  @Get()
  async list(@Query() query: Fields) {
    return toAdminPage(await this.catalog.list(parseAdminFilter(query), parsePage(query)));
  }

  @Post()
  async create(@Body() body: unknown) {
    return toAdminProduct(await this.products.create(parseNewProduct(body)));
  }

  @Get(':productId')
  async get(@Param('productId', IdPipe) productId: number) {
    return toAdminProduct(await this.catalog.get(productId));
  }

  @Patch(':productId')
  async update(@Param('productId', IdPipe) productId: number, @Body() body: unknown) {
    return toAdminProduct(await this.products.update(productId, parseProductChanges(body)));
  }

  @Delete(':productId')
  @HttpCode(204)
  delete(@Param('productId', IdPipe) productId: number): Promise<void> {
    return this.products.delete(productId);
  }

  @Post(':productId/skus')
  async createSku(@Param('productId', IdPipe) productId: number, @Body() body: unknown) {
    return toAdminSku(await this.skus.create(productId, parseNewSku(body)));
  }
}
