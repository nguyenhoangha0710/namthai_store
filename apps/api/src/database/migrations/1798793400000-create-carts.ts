import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCarts1798793400000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE carts (
        customer_id bigint PRIMARY KEY REFERENCES accounts (id)
      )
    `);
    await runner.query(`
      CREATE TABLE cart_items (
        customer_id bigint NOT NULL REFERENCES carts (customer_id),
        sku_id bigint NOT NULL REFERENCES skus (id),
        qty integer NOT NULL CONSTRAINT cart_items_qty_check CHECK (qty >= 1),
        added_at timestamptz NOT NULL,
        PRIMARY KEY (customer_id, sku_id)
      )
    `);
    await runner.query('CREATE INDEX cart_items_by_sku ON cart_items (sku_id)');
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE cart_items');
    await runner.query('DROP TABLE carts');
  }
}
