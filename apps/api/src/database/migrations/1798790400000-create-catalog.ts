import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCatalog1798790400000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE categories (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        parent_id bigint REFERENCES categories (id),
        name text NOT NULL,
        CONSTRAINT categories_parent_check CHECK (parent_id <> id)
      )
    `);
    await runner.query(`
      CREATE TABLE sports (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        name text NOT NULL CONSTRAINT sports_name_unique UNIQUE
      )
    `);
    await runner.query(`
      CREATE TABLE products (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        category_id bigint NOT NULL CONSTRAINT products_category_fk REFERENCES categories (id),
        name text NOT NULL,
        name_key text NOT NULL,
        description text,
        status text NOT NULL
          CONSTRAINT products_status_check CHECK (status IN ('DRAFT', 'ACTIVE', 'STOPPED'))
      )
    `);
    await runner.query(`
      CREATE TABLE product_sports (
        product_id bigint NOT NULL REFERENCES products (id),
        sport_id bigint NOT NULL CONSTRAINT product_sports_sport_fk REFERENCES sports (id),
        PRIMARY KEY (product_id, sport_id)
      )
    `);
    await runner.query('CREATE INDEX product_sports_by_sport ON product_sports (sport_id)');
    // The key columns hold the lower case option, or '' when it does not apply.
    await runner.query(`
      CREATE TABLE skus (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        product_id bigint NOT NULL REFERENCES products (id),
        color text,
        color_key text NOT NULL,
        size_label text,
        size_key text NOT NULL,
        price_vnd integer NOT NULL CONSTRAINT skus_price_check CHECK (price_vnd >= 1),
        status text NOT NULL
          CONSTRAINT skus_status_check CHECK (status IN ('DRAFT', 'ACTIVE', 'STOPPED')),
        CONSTRAINT skus_color_check CHECK ((color IS NULL) = (color_key = '')),
        CONSTRAINT skus_size_check CHECK ((size_label IS NULL) = (size_key = '')),
        CONSTRAINT skus_variant_unique UNIQUE (product_id, color_key, size_key),
        CONSTRAINT skus_product_unique UNIQUE (product_id, id)
      )
    `);
    await runner.query(`
      CREATE TABLE product_images (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        product_id bigint NOT NULL REFERENCES products (id),
        sku_id bigint,
        image_ref text NOT NULL,
        position integer NOT NULL CONSTRAINT product_images_position_check CHECK (position >= 1),
        CONSTRAINT product_images_position_unique UNIQUE (product_id, position),
        CONSTRAINT product_images_sku_fk
          FOREIGN KEY (product_id, sku_id) REFERENCES skus (product_id, id)
      )
    `);
    await runner.query(`
      CREATE TABLE sku_codes (
        code text PRIMARY KEY
          CONSTRAINT sku_codes_format_check CHECK (code ~ '^[A-Z0-9][A-Z0-9._-]{0,49}$'),
        sku_id bigint REFERENCES skus (id) ON DELETE SET NULL,
        valid_from timestamptz NOT NULL,
        valid_to timestamptz,
        CONSTRAINT sku_codes_owner_check CHECK (valid_to IS NOT NULL OR sku_id IS NOT NULL),
        CONSTRAINT sku_codes_period_check CHECK (valid_to >= valid_from)
      )
    `);
    await runner.query(`
      CREATE UNIQUE INDEX sku_codes_one_current_per_sku ON sku_codes (sku_id)
        WHERE valid_to IS NULL
    `);
    await runner.query('CREATE INDEX sku_codes_by_sku ON sku_codes (sku_id)');
    // A row may only be closed once and lose its SKU. Nothing else about the history changes.
    await runner.query(`
      CREATE FUNCTION protect_sku_codes() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP = 'UPDATE'
          AND NEW.code = OLD.code
          AND NEW.valid_from = OLD.valid_from
          AND (NEW.sku_id IS NULL OR NEW.sku_id = OLD.sku_id)
          AND (OLD.valid_to IS NULL OR NEW.valid_to = OLD.valid_to)
        THEN
          RETURN NEW;
        END IF;
        RAISE EXCEPTION 'The SKU code history is permanent';
      END
      $$
    `);
    await runner.query(`
      CREATE TRIGGER sku_codes_protect BEFORE UPDATE OR DELETE ON sku_codes
        FOR EACH ROW EXECUTE FUNCTION protect_sku_codes()
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE sku_codes');
    await runner.query('DROP FUNCTION protect_sku_codes()');
    await runner.query('DROP TABLE product_images');
    await runner.query('DROP TABLE skus');
    await runner.query('DROP TABLE product_sports');
    await runner.query('DROP TABLE products');
    await runner.query('DROP TABLE sports');
    await runner.query('DROP TABLE categories');
  }
}
