import type { DataSourceOptions } from 'typeorm';
import { AccountEntity } from '../modules/identity/infrastructure/typeorm/account.entity';
import { CreateAccounts1798780800000 } from './migrations/1798780800000-create-accounts';

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [AccountEntity],
    migrations: [CreateAccounts1798780800000],
    synchronize: false,
    migrationsRun: false,
    connectTimeoutMS: 5_000,
  };
}
