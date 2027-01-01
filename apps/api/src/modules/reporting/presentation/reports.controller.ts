import { Controller, Get, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Fields } from '../../../http/request-fields';
import { AdminGuard } from '../../identity/presentation/admin.guard';
import { GetSales } from '../application/get-sales';
import { ReportErrors } from './report-errors';
import { parseReportDays } from './report-input';

@Controller('api/v1/admin/reports')
@UseGuards(AdminGuard)
@UseInterceptors(ReportErrors)
export class ReportsController {
  constructor(private readonly getSales: GetSales) {}

  @Get('sales')
  async sales(@Query() query: Fields) {
    const sales = await this.getSales.execute(parseReportDays(query));
    const { fromDate, toDate, ticketCount, unitCount, totalVnd } = sales;
    return { fromDate, toDate, ticketCount, unitCount, totalVnd };
  }
}
