import 'reflect-metadata';
import { Database } from './database/database';
import { BootstrapAdmin } from './modules/identity/application/bootstrap-admin';
import { EmailInUseError } from './modules/identity/application/ports/account-repository';
import { ServiceUnavailableError } from './modules/identity/application/ports/service-unavailable';
import { InvalidRegistrationError } from './modules/identity/domain/account';
import { Argon2PasswordHasher } from './modules/identity/infrastructure/argon2-password-hasher';
import { TypeOrmAccountRepository } from './modules/identity/infrastructure/typeorm/typeorm-account-repository';

const VARIABLES = { email: 'NT_ADMIN_EMAIL', password: 'NT_ADMIN_PASSWORD' };

async function main(): Promise<void> {
  const { NT_DATABASE_URL, NT_ADMIN_EMAIL, NT_ADMIN_PASSWORD } = process.env;
  const database = new Database(NT_DATABASE_URL);
  const accounts = new TypeOrmAccountRepository(database);
  const bootstrap = new BootstrapAdmin(accounts, new Argon2PasswordHasher());
  try {
    const result = await bootstrap.execute(NT_ADMIN_EMAIL, NT_ADMIN_PASSWORD);
    console.log(result === 'created' ? 'Admin created.' : 'An admin already exists. Skipped.');
  } finally {
    await database.onApplicationShutdown();
  }
}

// Messages name the variable but never its value.
function explain(error: unknown): string {
  if (error instanceof InvalidRegistrationError) {
    return `${VARIABLES[error.field]} is missing or does not meet the account rules.`;
  }
  if (error instanceof EmailInUseError) return 'NT_ADMIN_EMAIL already belongs to a customer.';
  if (error instanceof ServiceUnavailableError) {
    return 'Cannot use the database. Check NT_DATABASE_URL and run migration:run first.';
  }
  return 'Unexpected error.';
}

main().catch((error: unknown) => {
  console.error(explain(error));
  process.exitCode = 1;
});
