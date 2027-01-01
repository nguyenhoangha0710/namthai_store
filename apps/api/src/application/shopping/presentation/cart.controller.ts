import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { IdPipe } from '../../../http/request-fields';
import type { Identity } from '../../../modules/identity/application/authenticate';
import { CurrentIdentity } from '../../../modules/identity/presentation/access.guard';
import { CustomerGuard } from '../../../modules/identity/presentation/customer.guard';
import { MyCart } from '../my-cart';
import { CartErrors } from './cart-errors';
import { parseNewLine, parseQuantity } from './cart-input';
import { toCart } from './cart-view';

@Controller('api/v1/cart')
@UseGuards(CustomerGuard)
@UseInterceptors(CartErrors)
export class CartController {
  constructor(private readonly cart: MyCart) {}

  @Get()
  async get(@CurrentIdentity() { accountId }: Identity) {
    return toCart(await this.cart.get(accountId));
  }

  @Post('items')
  @HttpCode(200)
  async add(@CurrentIdentity() { accountId }: Identity, @Body() body: unknown) {
    return toCart(await this.cart.add(accountId, parseNewLine(body)));
  }

  @Put('items/:skuId')
  async set(
    @CurrentIdentity() { accountId }: Identity,
    @Param('skuId', IdPipe) skuId: number,
    @Body() body: unknown,
  ) {
    return toCart(await this.cart.set(accountId, { skuId, quantity: parseQuantity(body) }));
  }

  @Delete('items/:skuId')
  async remove(@CurrentIdentity() { accountId }: Identity, @Param('skuId', IdPipe) skuId: number) {
    return toCart(await this.cart.remove(accountId, skuId));
  }
}
