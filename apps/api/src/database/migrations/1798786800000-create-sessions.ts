import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSessions1798786800000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE sessions (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        account_id bigint NOT NULL REFERENCES accounts (id),
        sid uuid NOT NULL CONSTRAINT sessions_sid_unique UNIQUE,
        created_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        last_activity_at timestamptz NOT NULL,
        revoked_at timestamptz,
        CONSTRAINT sessions_lifetime_check CHECK (created_at < expires_at),
        CONSTRAINT sessions_activity_check
          CHECK (last_activity_at >= created_at AND last_activity_at < expires_at)
      )
    `);
    await runner.query(`
      CREATE TABLE refresh_tokens (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        session_id bigint NOT NULL REFERENCES sessions (id),
        token_hash bytea NOT NULL CONSTRAINT refresh_tokens_hash_unique UNIQUE,
        issued_at timestamptz NOT NULL,
        consumed_at timestamptz,
        CONSTRAINT refresh_tokens_consumed_check
          CHECK (consumed_at IS NULL OR consumed_at >= issued_at)
      )
    `);
    await runner.query(`
      CREATE UNIQUE INDEX refresh_tokens_one_unused_per_session
        ON refresh_tokens (session_id) WHERE consumed_at IS NULL
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE refresh_tokens');
    await runner.query('DROP TABLE sessions');
  }
}
