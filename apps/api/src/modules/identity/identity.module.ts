import { Module } from '@nestjs/common';
import { Database } from '../../database/database';
import { DatabaseModule } from '../../database/database.module';
import { RegisterCustomer } from './application/register-customer';
import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher';
import { TypeOrmAccountRepository } from './infrastructure/typeorm/typeorm-account-repository';
import { AccountsController } from './presentation/accounts.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [AccountsController],
  providers: [
    {
      provide: RegisterCustomer,
      inject: [Database],
      useFactory: (database: Database) =>
        new RegisterCustomer(new TypeOrmAccountRepository(database), new Argon2PasswordHasher()),
    },
  ],
})
export class IdentityModule {}
