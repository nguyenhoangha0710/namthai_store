import { Module } from '@nestjs/common';
import { useCase } from '../shared/use-case';
import { Database } from './database';
import { Transactions } from './transactions';

@Module({
  providers: [
    { provide: Database, useFactory: () => new Database(process.env.NT_DATABASE_URL) },
    useCase(Transactions, [Database]),
  ],
  exports: [Database, Transactions],
})
export class DatabaseModule {}
