import type { MigrationInterface, QueryRunner } from 'typeorm';

// Approved by the shop owner as CAT-Q1. No API edits these lists, so change them in a new migration.
const CATEGORIES: Readonly<Record<string, readonly string[]>> = {
  Giày: ['Giày đá bóng', 'Giày cầu lông', 'Giày bóng chuyền', 'Giày chạy bộ', 'Giày gym'],
  'Đồ thể thao': [
    'Đồ đá bóng',
    'Đồ cầu lông',
    'Đồ bóng chuyền',
    'Đồ bộ',
    'Áo khoác',
    'Áo giữ nhiệt',
  ],
  'Phụ kiện': ['Balo', 'Tất', 'Băng keo', 'Bóng', 'Chai xịt khử mùi'],
};
const SPORTS = ['Đá bóng', 'Cầu lông', 'Bóng chuyền', 'Chạy bộ', 'Gym'];

export class SeedTaxonomy1798790460000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    for (const [group, children] of Object.entries(CATEGORIES)) {
      const [parent] = (await runner.query(
        'INSERT INTO categories (name) VALUES ($1) RETURNING id',
        [group],
      )) as { id: string }[];
      for (const name of children) {
        await runner.query('INSERT INTO categories (parent_id, name) VALUES ($1, $2)', [
          parent?.id,
          name,
        ]);
      }
    }
    for (const name of SPORTS) await runner.query('INSERT INTO sports (name) VALUES ($1)', [name]);
  }

  // Fails while products use these rows, so reverting cannot lose shop data.
  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DELETE FROM categories');
    await runner.query('DELETE FROM sports');
  }
}
