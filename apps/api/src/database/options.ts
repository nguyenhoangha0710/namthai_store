import type { DataSourceOptions } from 'typeorm';
import { AccountEntity } from '../modules/identity/infrastructure/typeorm/account.entity';
import { CreateAccounts1798780800000 } from './migrations/1798780800000-create-accounts';
import { CreateSessions1798786800000 } from './migrations/1798786800000-create-sessions';
import { CreateCatalog1798790400000 } from './migrations/1798790400000-create-catalog';
import { SeedTaxonomy1798790460000 } from './migrations/1798790460000-seed-taxonomy';
import { CreateInventory1798790520000 } from './migrations/1798790520000-create-inventory';
import { CreateStockEvents1798792800000 } from './migrations/1798792800000-create-stock-events';
import { CreateCarts1798793400000 } from './migrations/1798793400000-create-carts';
import { CreateTickets1798796400000 } from './migrations/1798796400000-create-tickets';
import { IndexCompletedTickets1798800000000 } from './migrations/1798800000000-index-completed-tickets';
import { CreatePictures1798864800000 } from './migrations/1798864800000-create-pictures';

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [AccountEntity],
    migrations: [
      CreateAccounts1798780800000,
      CreateSessions1798786800000,
      CreateCatalog1798790400000,
      SeedTaxonomy1798790460000,
      CreateInventory1798790520000,
      CreateStockEvents1798792800000,
      CreateCarts1798793400000,
      CreateTickets1798796400000,
      IndexCompletedTickets1798800000000,
      CreatePictures1798864800000,
    ],
    synchronize: false,
    migrationsRun: false,
    connectTimeoutMS: 5_000,
  };
}
