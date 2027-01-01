import { Module } from '@nestjs/common';
import { Database } from '../../database/database';
import { DatabaseModule } from '../../database/database.module';
import { Authenticate } from './application/authenticate';
import { LogIn } from './application/log-in';
import { LogOut } from './application/log-out';
import { LoginIssuer } from './application/login-issuer';
import { Clock } from './application/ports/clock';
import { RefreshSession } from './application/refresh-session';
import { RegisterCustomer } from './application/register-customer';
import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher';
import { JoseAccessTokens, parseJwtSecret } from './infrastructure/jose-access-tokens';
import { Sha256RefreshTokens } from './infrastructure/sha256-refresh-tokens';
import { TypeOrmAccountRepository } from './infrastructure/typeorm/typeorm-account-repository';
import { TypeOrmSessionRepository } from './infrastructure/typeorm/typeorm-session-repository';
import { AccessGuard } from './presentation/access.guard';
import { AccountsController } from './presentation/accounts.controller';
import { LoginAttempts } from './presentation/login-attempts';
import { MeController } from './presentation/me.controller';
import { SessionsController } from './presentation/sessions.controller';

const infrastructure = [
  Clock,
  Argon2PasswordHasher,
  Sha256RefreshTokens,
  {
    provide: JoseAccessTokens,
    useFactory: () => new JoseAccessTokens(parseJwtSecret(process.env.NT_JWT_SECRET)),
  },
  {
    provide: TypeOrmAccountRepository,
    inject: [Database],
    useFactory: (database: Database) => new TypeOrmAccountRepository(database),
  },
  {
    provide: TypeOrmSessionRepository,
    inject: [Database],
    useFactory: (database: Database) => new TypeOrmSessionRepository(database),
  },
];

// Use cases stay free of NestJS, so their dependencies are listed here in constructor order.
const useCases = [
  useCase(RegisterCustomer, [TypeOrmAccountRepository, Argon2PasswordHasher]),
  useCase(LoginIssuer, [JoseAccessTokens]),
  useCase(LogIn, [
    TypeOrmAccountRepository,
    Argon2PasswordHasher,
    TypeOrmSessionRepository,
    Sha256RefreshTokens,
    LoginIssuer,
    Clock,
  ]),
  useCase(RefreshSession, [TypeOrmSessionRepository, Sha256RefreshTokens, LoginIssuer, Clock]),
  useCase(LogOut, [TypeOrmSessionRepository, Sha256RefreshTokens, Clock]),
  useCase(Authenticate, [JoseAccessTokens, TypeOrmSessionRepository, Clock]),
];

@Module({
  imports: [DatabaseModule],
  controllers: [AccountsController, SessionsController, MeController],
  providers: [
    ...infrastructure,
    ...useCases,
    { provide: LoginAttempts, useFactory: () => new LoginAttempts() },
    AccessGuard,
  ],
  exports: [Authenticate, AccessGuard],
})
export class IdentityModule {}

type Dependencies<Arguments extends unknown[]> = {
  [Index in keyof Arguments]: new (...args: never[]) => Arguments[Index];
};

// The compiler checks that each dependency fits the constructor parameter in the same place.
function useCase<Arguments extends unknown[], Instance>(
  type: new (...args: Arguments) => Instance,
  inject: [...Dependencies<Arguments>],
) {
  return { provide: type, inject, useFactory: (...args: Arguments) => new type(...args) };
}
