import process from 'node:process';
import { after, before, beforeEach } from 'node:test';
import { URL } from 'node:url';
import pg from 'pg';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../dist/database/options.js';

const baseUrl = process.env.NT_TEST_DATABASE_URL;
export const options = { skip: baseUrl ? false : 'NT_TEST_DATABASE_URL is not set' };

// Gives a test file its own throwaway schema, so existing tables are never touched.
export function useTestSchema(name) {
  const schema = `${name}_${process.pid}`;
  const db = {
    query: async (sql, values) => (await db.client.query(sql, values)).rows,
    accounts: () => db.query('SELECT * FROM accounts ORDER BY id'),
    sessions: () => db.query('SELECT * FROM sessions ORDER BY id'),
    tokens: () => db.query('SELECT * FROM refresh_tokens ORDER BY id'),
  };
  if (!baseUrl) return db;

  before(async () => {
    db.client = new pg.Client(baseUrl);
    await db.client.connect();
    await db.client.query(`CREATE SCHEMA ${schema}`);
    await db.client.query(`SET search_path TO ${schema}`);
    const scoped = new URL(baseUrl);
    scoped.searchParams.set('options', `-c search_path=${schema}`);
    db.url = scoped.href;
    db.source = await new DataSource(databaseOptions(db.url)).initialize();
    await db.source.runMigrations();
  });
  beforeEach(() =>
    db.query(`TRUNCATE accounts, sessions, refresh_tokens, products, product_sports,
      product_images, skus, sku_codes, inventory, stock_events, carts, cart_items RESTART IDENTITY`),
  );
  after(async () => {
    await db.source?.destroy();
    await db.client?.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await db.client?.end();
  });
  return db;
}
