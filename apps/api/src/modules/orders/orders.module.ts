import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { Transactions } from '../../database/transactions';
import { CompletedTickets } from './application/ports/completed-tickets';
import { TypeOrmCompletedTickets } from './infrastructure/typeorm/typeorm-completed-tickets';

// Lets Reporting read completed tickets. It cannot reach anything that changes them.
@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: CompletedTickets,
      inject: [Transactions],
      useFactory: (transactions: Transactions) => new TypeOrmCompletedTickets(transactions),
    },
  ],
  exports: [CompletedTickets],
})
export class OrdersModule {}
