import type { EntityManager } from 'typeorm';
import type { AccountDirectory } from '../../application/ports/account-directory';

export class TypeOrmAccountDirectory implements AccountDirectory {
  constructor(private readonly manager: EntityManager) {}

  async findEmail(accountId: number): Promise<string | null> {
    const [row] = await this.manager.query<{ email: string }[]>(
      'SELECT email FROM accounts WHERE id = $1',
      [accountId],
    );
    return row?.email ?? null;
  }
}
