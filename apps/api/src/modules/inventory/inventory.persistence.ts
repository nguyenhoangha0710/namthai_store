import type { EntityManager } from 'typeorm';
import type { Stock } from './application/ports/stock';
import { TypeOrmStock } from './infrastructure/typeorm/typeorm-stock';

// Lets a shared use case run Inventory inside its own transaction without seeing the tables.
export const inventoryStock = (manager: EntityManager): Stock => new TypeOrmStock(manager);
