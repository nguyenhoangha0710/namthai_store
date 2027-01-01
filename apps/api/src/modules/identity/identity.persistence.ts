import type { EntityManager } from 'typeorm';
import type { AccountDirectory } from './application/ports/account-directory';
import { TypeOrmAccountDirectory } from './infrastructure/typeorm/typeorm-account-directory';

// Lets a shared use case read accounts inside its own transaction without seeing the tables.
export const accountDirectory = (manager: EntityManager): AccountDirectory =>
  new TypeOrmAccountDirectory(manager);
