import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SeedTaxonomy1798790460000 } from '../../../dist/database/migrations/1798790460000-seed-taxonomy.js';
import { GetFilters } from '../../../dist/modules/catalog/application/get-filters.js';

test('returns what storage holds', async () => {
  const taxonomy = { categories: [{ categoryId: 1, parentId: null, name: 'Giày' }], sports: [] };
  assert.equal(await new GetFilters({ read: async () => taxonomy }).execute(), taxonomy);
});

test('CAT-Q1: the seed has 3 groups, 16 kinds below them and 5 sports', async () => {
  const added = { groups: [], kinds: [], sports: [] };
  const runner = {
    query: async (sql, values) => {
      if (sql.includes('sports')) added.sports.push(values[0]);
      else if (sql.includes('parent_id')) added.kinds.push(values);
      else return [{ id: added.groups.push(values[0]) }];
    },
  };
  await new SeedTaxonomy1798790460000().up(runner);
  assert.deepEqual(added.groups, ['Giày', 'Đồ thể thao', 'Phụ kiện']);
  assert.equal(added.kinds.length, 16);
  assert.ok(added.kinds.every(([parent]) => parent >= 1 && parent <= 3));
  assert.deepEqual(added.sports, ['Đá bóng', 'Cầu lông', 'Bóng chuyền', 'Chạy bộ', 'Gym']);
});
