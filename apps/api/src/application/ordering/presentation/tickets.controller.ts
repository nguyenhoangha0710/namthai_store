import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { parsePage } from '../../../http/query-fields';
import { type Fields, IdPipe } from '../../../http/request-fields';
import type { Identity } from '../../../modules/identity/application/authenticate';
import { CurrentIdentity } from '../../../modules/identity/presentation/access.guard';
import { CustomerGuard } from '../../../modules/identity/presentation/customer.guard';
import { CloseTicket } from '../close-ticket';
import { PlaceOrder } from '../place-order';
import { ViewTickets } from '../view-tickets';
import { PurchaseErrors, TicketErrors } from './ticket-errors';
import { parsePurchase, parseRequestKey } from './ticket-input';
import { toClosedTicket, toPlacedOrder, toTicket, toTicketPage } from './ticket-views';

@Controller('api/v1/tickets')
@UseGuards(CustomerGuard)
@UseInterceptors(TicketErrors)
export class TicketsController {
  constructor(
    private readonly placeOrder: PlaceOrder,
    private readonly tickets: ViewTickets,
    private readonly closeTicket: CloseTicket,
  ) {}

  @Post()
  @HttpCode(200)
  @UseInterceptors(PurchaseErrors)
  async create(
    @CurrentIdentity() { accountId }: Identity,
    @Headers('idempotency-key') header: string | undefined,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const request = { customerId: accountId, requestKey: parseRequestKey(header) };
    const order = await this.placeOrder.execute(request, parsePurchase(body));
    if (order.created) {
      response.statusCode = 201;
      response.setHeader('Location', `/api/v1/tickets/${order.ticketId}`);
    }
    return toPlacedOrder(order);
  }

  @Get()
  async list(@CurrentIdentity() { accountId }: Identity, @Query() query: Fields) {
    return toTicketPage(await this.tickets.listOwn(accountId, parsePage(query)));
  }

  @Get(':ticketId')
  async get(
    @CurrentIdentity() { accountId }: Identity,
    @Param('ticketId', IdPipe) ticketId: number,
  ) {
    return toTicket(await this.tickets.getOwn(ticketId, accountId));
  }

  @Post(':ticketId/cancellations')
  @HttpCode(200)
  async cancel(
    @CurrentIdentity() { accountId }: Identity,
    @Param('ticketId', IdPipe) ticketId: number,
  ) {
    return toClosedTicket(await this.closeTicket.cancel(ticketId, accountId));
  }
}
