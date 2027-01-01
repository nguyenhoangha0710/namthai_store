import type { DataSource, EntityManager } from 'typeorm';
import type { Database } from '../../../../database/database';
import {
  type AccountRepository,
  type AccountWithPassword,
  EmailInUseError,
} from '../../application/ports/account-repository';
import type { NewAccount } from '../../domain/account';
import { AccountEntity } from './account.entity';
import { driverError, toServiceUnavailable } from '../../../../database/storage-failure';

const UNIQUE_VIOLATION = '23505';
const EMAIL_CONSTRAINT = 'accounts_email_key_unique';
// Any fixed number works, as long as no other feature locks the same one.
const FIRST_ADMIN_LOCK = 1_798_786_800;

export class TypeOrmAccountRepository implements AccountRepository {
  constructor(private readonly database: Database) {}

  add(account: NewAccount): Promise<number> {
    return this.run(({ manager }) => insert(manager, account));
  }

  findByEmailKey(emailKey: string): Promise<AccountWithPassword | null> {
    return this.run(async ({ manager }) => {
      const row = await manager.findOneBy(AccountEntity, { emailKey });
      if (!row) return null;
      const { id, email, role, passwordHash } = row;
      return { accountId: Number(id), email, role, passwordHash };
    });
  }

  hasAdmin(): Promise<boolean> {
    return this.run(({ manager }) => adminExists(manager));
  }

  addFirstAdmin(admin: NewAccount): Promise<boolean> {
    return this.run((source) =>
      source.transaction(async (manager) => {
        await manager.query('SELECT pg_advisory_xact_lock($1)', [FIRST_ADMIN_LOCK]);
        if (await adminExists(manager)) return false;
        await insert(manager, admin);
        return true;
      }),
    );
  }

  private async run<T>(work: (source: DataSource) => Promise<T>): Promise<T> {
    try {
      return await work(await this.database.connect());
    } catch (error) {
      const { code, constraint } = driverError(error);
      if (code === UNIQUE_VIOLATION && constraint === EMAIL_CONSTRAINT) throw new EmailInUseError();
      throw toServiceUnavailable(error);
    }
  }
}

async function insert(manager: EntityManager, account: NewAccount): Promise<number> {
  const result = await manager.insert(AccountEntity, { ...account });
  return Number(result.identifiers[0]?.id);
}

function adminExists(manager: EntityManager): Promise<boolean> {
  return manager.existsBy(AccountEntity, { role: 'ADMIN' });
}
