import type { OnApplicationShutdown } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { databaseOptions } from './options';

// Connects on first use, so the API and /health start without PostgreSQL.
export class Database implements OnApplicationShutdown {
  private connection: Promise<DataSource> | undefined;

  constructor(private readonly url: string | undefined) {}

  connect(): Promise<DataSource> {
    this.connection ??= this.open().catch((error: unknown) => {
      // Forget the failure so the next request tries again.
      this.connection = undefined;
      throw error;
    });
    return this.connection;
  }

  async onApplicationShutdown(): Promise<void> {
    const source = await this.connection?.catch(() => undefined);
    await source?.destroy();
  }

  private async open(): Promise<DataSource> {
    if (!this.url) throw new Error('NT_DATABASE_URL is not set');
    return new DataSource(databaseOptions(this.url)).initialize();
  }
}
