import { Module } from '@nestjs/common';
import { Database } from './database';

@Module({
  providers: [{ provide: Database, useFactory: () => new Database(process.env.NT_DATABASE_URL) }],
  exports: [Database],
})
export class DatabaseModule {}
