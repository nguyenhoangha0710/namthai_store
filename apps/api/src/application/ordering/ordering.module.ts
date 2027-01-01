import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { Transactions } from '../../database/transactions';
import { IdentityModule } from '../../modules/identity/identity.module';
import { useCase } from '../../shared/use-case';
import { CloseTicket } from './close-ticket';
import { TypeOrmOrderingUnitOfWork } from './infrastructure/typeorm/typeorm-ordering-unit-of-work';
import { PlaceOrder } from './place-order';
import { AdminTicketsController } from './presentation/admin-tickets.controller';
import { TicketsController } from './presentation/tickets.controller';
import { ViewTickets } from './view-tickets';

// Combines Orders with Catalog, Inventory and Cart, which never call each other (ADR-002).
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [TicketsController, AdminTicketsController],
  providers: [
    useCase(TypeOrmOrderingUnitOfWork, [Transactions]),
    useCase(PlaceOrder, [TypeOrmOrderingUnitOfWork]),
    useCase(CloseTicket, [TypeOrmOrderingUnitOfWork]),
    useCase(ViewTickets, [TypeOrmOrderingUnitOfWork]),
  ],
})
export class OrderingModule {}
