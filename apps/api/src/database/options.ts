import type { DataSourceOptions } from 'typeorm';
import { AccountEntity } from '../modules/identity/infrastructure/typeorm/account.entity';
import { CreateAccounts1798780800000 } from './migrations/1798780800000-create-accounts';
import { CreateSessions1798786800000 } from './migrations/1798786800000-create-sessions';

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [AccountEntity],
    migrations: [CreateAccounts1798780800000, CreateSessions1798786800000],
    synchronize: false,
    migrationsRun: false,
    connectTimeoutMS: 5_000,
  };
}
