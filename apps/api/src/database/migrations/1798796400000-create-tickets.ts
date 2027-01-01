import type { MigrationInterface, QueryRunner } from 'typeorm';

const TICKET_TABLES = ['ticket_items', 'ticket_events'];

// Also lets stock events belong to a ticket (INV-Q8).
export class CreateTickets1798796400000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE tickets (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        customer_id bigint NOT NULL REFERENCES accounts (id),
        request_key text NOT NULL CONSTRAINT tickets_request_key_check CHECK (request_key ~ '\\S'),
        purchase_source text NOT NULL
          CONSTRAINT tickets_source_check CHECK (purchase_source IN ('BUY_NOW', 'CART')),
        status text NOT NULL CONSTRAINT tickets_status_check
          CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED', 'REJECTED')),
        created_at timestamptz NOT NULL,
        closed_at timestamptz,
        CONSTRAINT tickets_request_unique UNIQUE (customer_id, request_key),
        CONSTRAINT tickets_closed_check
          CHECK ((status = 'PENDING') = (closed_at IS NULL) AND closed_at >= created_at)
      )
    `);
    await runner.query(
      'CREATE INDEX tickets_by_customer_and_time ON tickets (customer_id, created_at, id)',
    );
    await runner.query(
      'CREATE INDEX tickets_by_status_and_time ON tickets (status, created_at, id)',
    );
    await runner.query(`
      CREATE TABLE ticket_items (
        ticket_id bigint NOT NULL REFERENCES tickets (id),
        sku_id bigint NOT NULL REFERENCES skus (id),
        qty integer NOT NULL CONSTRAINT ticket_items_qty_check CHECK (qty >= 1),
        unit_price_vnd integer NOT NULL
          CONSTRAINT ticket_items_price_check CHECK (unit_price_vnd >= 0),
        code_at_sale text NOT NULL,
        name_at_sale text NOT NULL,
        color_at_sale text,
        size_at_sale text,
        PRIMARY KEY (ticket_id, sku_id)
      )
    `);
    await runner.query('CREATE INDEX ticket_items_by_sku ON ticket_items (sku_id)');
    await runner.query(`
      CREATE TABLE ticket_events (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        ticket_id bigint NOT NULL REFERENCES tickets (id),
        actor_id bigint NOT NULL REFERENCES accounts (id),
        kind text NOT NULL CONSTRAINT ticket_events_kind_check
          CHECK (kind IN ('CREATED', 'COMPLETED', 'CANCELLED', 'REJECTED')),
        reason text,
        occurred_at timestamptz NOT NULL,
        CONSTRAINT ticket_events_reason_check
          CHECK (CASE WHEN kind = 'REJECTED' THEN coalesce(reason, '') ~ '\\S'
                 ELSE reason IS NULL END),
        CONSTRAINT ticket_events_kind_unique UNIQUE (ticket_id, kind)
      )
    `);
    await runner.query(`
      CREATE UNIQUE INDEX ticket_events_one_end ON ticket_events (ticket_id)
        WHERE kind <> 'CREATED'
    `);
    await this.protectHistory(runner);
    await this.extendStockEvents(runner);
  }

  // Refuses when tickets already moved stock, because the old rules have no place for them.
  async down(runner: QueryRunner): Promise<void> {
    await runner.query('ALTER TABLE stock_events DROP CONSTRAINT stock_events_kind_check');
    await runner.query(`
      ALTER TABLE stock_events ADD CONSTRAINT stock_events_kind_check CHECK (
        kind = 'ADJUST' AND delta_hand <> 0 AND delta_held = 0
        AND reason IS NOT NULL AND reason ~ '\\S'
      )
    `);
    await runner.query('ALTER TABLE stock_events DROP COLUMN ticket_id');
    for (const table of [...TICKET_TABLES, 'tickets']) await runner.query(`DROP TABLE ${table}`);
    await runner.query('DROP FUNCTION protect_ticket_history()');
    await runner.query('DROP FUNCTION protect_tickets()');
  }

  // A ticket can only close, once. Its lines and events never change.
  private async protectHistory(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE FUNCTION protect_tickets() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP = 'DELETE' OR OLD.status <> 'PENDING'
          OR (NEW.id, NEW.customer_id, NEW.request_key, NEW.purchase_source, NEW.created_at)
            <> (OLD.id, OLD.customer_id, OLD.request_key, OLD.purchase_source, OLD.created_at)
        THEN
          RAISE EXCEPTION 'A ticket can only be closed once';
        END IF;
        RETURN NEW;
      END
      $$
    `);
    await runner.query(`
      CREATE TRIGGER tickets_protect BEFORE UPDATE OR DELETE ON tickets
        FOR EACH ROW EXECUTE FUNCTION protect_tickets()
    `);
    await runner.query(`
      CREATE FUNCTION protect_ticket_history() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'The history of a ticket cannot be changed or deleted';
      END
      $$
    `);
    for (const table of TICKET_TABLES) {
      await runner.query(`
        CREATE TRIGGER ${table}_protect BEFORE UPDATE OR DELETE ON ${table}
          FOR EACH ROW EXECUTE FUNCTION protect_ticket_history()
      `);
    }
  }

  private async extendStockEvents(runner: QueryRunner): Promise<void> {
    await runner.query(`
      ALTER TABLE stock_events
        ADD COLUMN ticket_id bigint,
        ADD CONSTRAINT stock_events_ticket_fk
          FOREIGN KEY (ticket_id, sku_id) REFERENCES ticket_items (ticket_id, sku_id),
        ADD CONSTRAINT stock_events_ticket_unique UNIQUE (ticket_id, sku_id, kind),
        DROP CONSTRAINT stock_events_kind_check,
        ADD CONSTRAINT stock_events_kind_check CHECK (
          CASE kind
            WHEN 'ADJUST' THEN ticket_id IS NULL AND delta_hand <> 0 AND delta_held = 0
              AND reason IS NOT NULL AND reason ~ '\\S'
            WHEN 'RESERVE' THEN ticket_id IS NOT NULL AND delta_hand = 0 AND delta_held > 0
            WHEN 'RELEASE' THEN ticket_id IS NOT NULL AND delta_hand = 0 AND delta_held < 0
            WHEN 'FULFILL' THEN ticket_id IS NOT NULL AND delta_hand = delta_held AND delta_held < 0
            ELSE false
          END
        )
    `);
    // What a ticket reserved leaves once, released or fulfilled.
    await runner.query(`
      CREATE UNIQUE INDEX stock_events_one_exit ON stock_events (ticket_id, sku_id)
        WHERE kind IN ('RELEASE', 'FULFILL')
    `);
  }
}
