import type { MigrationInterface, QueryRunner } from 'typeorm';

// Reports read completed tickets by the time of their confirmation.
export class IndexCompletedTickets1798800000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE INDEX tickets_completed_by_time ON tickets (closed_at) WHERE status = 'COMPLETED'
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP INDEX tickets_completed_by_time');
  }
}
