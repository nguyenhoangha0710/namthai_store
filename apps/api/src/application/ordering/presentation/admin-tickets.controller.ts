import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import { CloseTicket } from '../close-ticket';
import { ViewTickets } from '../view-tickets';
import { TicketErrors } from './ticket-errors';
import { parseRejection, parseStatus } from './ticket-input';
import { toAdminTicket, toClosedTicket, toTicketPage } from './ticket-views';

@Controller('api/v1/admin/tickets')
@UseGuards(AdminGuard)
@UseInterceptors(TicketErrors)
export class AdminTicketsController {
  constructor(
    private readonly tickets: ViewTickets,
    private readonly closeTicket: CloseTicket,
  ) {}

  @Get()
  async list(@Query() query: Fields) {
    return toTicketPage(await this.tickets.listQueue(parseStatus(query), parsePage(query)));
  }

  @Get(':ticketId')
  async get(@Param('ticketId', IdPipe) ticketId: number) {
    return toAdminTicket(await this.tickets.getAny(ticketId));
  }

  @Post(':ticketId/confirmations')
  @HttpCode(200)
  async confirm(
    @Param('ticketId', IdPipe) ticketId: number,
    @CurrentIdentity() { accountId }: Identity,
  ) {
    return toClosedTicket(await this.closeTicket.confirm(ticketId, accountId));
  }

  @Post(':ticketId/rejections')
  @HttpCode(200)
  async reject(
    @Param('ticketId', IdPipe) ticketId: number,
    @Body() body: unknown,
    @CurrentIdentity() { accountId }: Identity,
  ) {
    return toClosedTicket(await this.closeTicket.reject(ticketId, parseRejection(body), accountId));
  }
}
