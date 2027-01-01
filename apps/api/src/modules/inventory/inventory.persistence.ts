import type { EntityManager } from 'typeorm';
import { AdjustInventory } from './application/adjust-inventory';
import type { Stock } from './application/ports/stock';
import { TypeOrmStock } from './infrastructure/typeorm/typeorm-stock';
import { TypeOrmStockLedger } from './infrastructure/typeorm/typeorm-stock-ledger';

// Lets a shared use case run Inventory inside its own transaction without seeing the tables.
export const inventoryStock = (manager: EntityManager): Stock => new TypeOrmStock(manager);
export const inventoryAdjuster = (manager: EntityManager): AdjustInventory =>
  new AdjustInventory(new TypeOrmStockLedger(manager));
