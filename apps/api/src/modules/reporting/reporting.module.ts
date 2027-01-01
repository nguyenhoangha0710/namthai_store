import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { CompletedTickets } from '../orders/application/ports/completed-tickets';
import { OrdersModule } from '../orders/orders.module';
import { GetSales } from './application/get-sales';
import { ReportsController } from './presentation/reports.controller';

@Module({
  imports: [IdentityModule, OrdersModule],
  controllers: [ReportsController],
  providers: [
    {
      provide: GetSales,
      inject: [CompletedTickets],
      useFactory: (tickets: CompletedTickets) => new GetSales(tickets),
    },
  ],
})
export class ReportingModule {}
