import type { MigrationInterface, QueryRunner } from 'typeorm';

// Only manual adjustments so far. Orders will add the kinds that belong to a ticket (INV-Q8).
export class CreateStockEvents1798792800000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE stock_events (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        sku_id bigint NOT NULL REFERENCES inventory (sku_id),
        actor_id bigint NOT NULL REFERENCES accounts (id),
        kind text NOT NULL,
        delta_hand integer NOT NULL,
        delta_held integer NOT NULL,
        reason text,
        occurred_at timestamptz NOT NULL,
        CONSTRAINT stock_events_kind_check CHECK (
          kind = 'ADJUST' AND delta_hand <> 0 AND delta_held = 0
          AND reason IS NOT NULL AND reason ~ '\\S'
        )
      )
    `);
    await runner.query(
      'CREATE INDEX stock_events_by_sku_and_time ON stock_events (sku_id, occurred_at)',
    );
    await runner.query(`
      CREATE FUNCTION protect_stock_events() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'Stock events cannot be changed or deleted';
      END
      $$
    `);
    await runner.query(`
      CREATE TRIGGER stock_events_protect BEFORE UPDATE OR DELETE ON stock_events
        FOR EACH ROW EXECUTE FUNCTION protect_stock_events()
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE stock_events');
    await runner.query('DROP FUNCTION protect_stock_events()');
  }
}
