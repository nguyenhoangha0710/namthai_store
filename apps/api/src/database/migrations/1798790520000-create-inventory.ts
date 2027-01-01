import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInventory1798790520000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE inventory (
        sku_id bigint PRIMARY KEY REFERENCES skus (id),
        on_hand integer NOT NULL DEFAULT 0,
        reserved integer NOT NULL DEFAULT 0,
        CONSTRAINT inventory_balance_check CHECK (reserved >= 0 AND on_hand >= reserved)
      )
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE inventory');
  }
}
