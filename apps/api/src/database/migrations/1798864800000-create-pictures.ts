import type { MigrationInterface, QueryRunner } from 'typeorm';

// Pictures live here because the free host wipes its disk on every deploy (CAT-Q19).
export class CreatePictures1798864800000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE pictures (
        hash text PRIMARY KEY CONSTRAINT pictures_hash_check CHECK (hash ~ '^[0-9a-f]{64}$'),
        media_type text NOT NULL CONSTRAINT pictures_media_type_check
          CHECK (media_type IN ('image/jpeg', 'image/png', 'image/webp')),
        bytes bytea NOT NULL CONSTRAINT pictures_size_check
          CHECK (octet_length(bytes) BETWEEN 1 AND 1048576),
        uploaded_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE pictures');
  }
}
