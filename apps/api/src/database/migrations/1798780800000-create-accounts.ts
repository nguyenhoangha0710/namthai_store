import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAccounts1798780800000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE accounts (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        email text NOT NULL,
        email_key text NOT NULL CONSTRAINT accounts_email_key_unique UNIQUE,
        password_hash text NOT NULL,
        role text NOT NULL CONSTRAINT accounts_role_check CHECK (role IN ('CUSTOMER', 'ADMIN'))
      )
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE accounts');
  }
}
