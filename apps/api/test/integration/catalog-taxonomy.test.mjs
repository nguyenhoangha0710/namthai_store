import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { startApi } from '../support.mjs';

const db = useTestSchema('catalog_taxonomy');

test('AT-01: anyone reads the category tree and the sports', options, async (t) => {
  const api = await startApi(t, db.url);
  const { status, body } = await api.call('GET', '/catalog/filters');
  assert.equal(status, 200);
  assert.deepEqual(body.categories[0], { categoryId: 1, parentId: null, name: 'Giày' });
  assert.deepEqual(body.categories[1], { categoryId: 2, parentId: 1, name: 'Giày đá bóng' });
  const ids = body.categories.map(({ categoryId }) => categoryId);
  assert.equal(ids.length, 19);
  assert.ok(body.categories.every(({ parentId }) => parentId === null || ids.includes(parentId)));
  assert.deepEqual(body.sports[0], { sportId: 1, name: 'Đá bóng' });
  assert.equal(body.sports.length, 5);
});

test('reverting and applying the migrations does not double the lists', options, async () => {
  const counts = `SELECT (SELECT count(*) FROM categories) AS c, (SELECT count(*) FROM sports) AS s`;
  for (let step = 0; step < 3; step += 1) await db.source.undoLastMigration();
  await db.query(`INSERT INTO accounts (email, email_key, password_hash, role)
    VALUES ('a@example.com', 'a@example.com', 'x', 'CUSTOMER')`);
  await db.source.runMigrations();
  assert.deepEqual(await db.query(counts), [{ c: '19', s: '5' }]);
  assert.equal((await db.accounts()).length, 1);
});

test('the database refuses a category below itself and a sport listed twice', options, async () => {
  await assert.rejects(db.query('UPDATE categories SET parent_id = id'), {
    constraint: 'categories_parent_check',
  });
  await assert.rejects(db.query(`INSERT INTO sports (name) VALUES ('Gym')`), {
    constraint: 'sports_name_unique',
  });
});
