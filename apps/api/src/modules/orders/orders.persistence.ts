import type { EntityManager } from 'typeorm';
import type { TicketReader } from './application/ports/ticket-reader';
import type { TicketStore } from './application/ports/ticket-store';
import { TypeOrmTicketReader } from './infrastructure/typeorm/typeorm-ticket-reader';
import { TypeOrmTicketStore } from './infrastructure/typeorm/typeorm-ticket-store';

// Lets a shared use case run Orders inside its own transaction without seeing the tables.
export const ticketReader = (manager: EntityManager): TicketReader =>
  new TypeOrmTicketReader(manager);
export const ticketStore = (manager: EntityManager): TicketStore => new TypeOrmTicketStore(manager);
