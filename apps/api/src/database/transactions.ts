import { type DataSource, type EntityManager, TypeORMError } from 'typeorm';
import type { Database } from './database';
import { toServiceUnavailable } from './storage-failure';

type Work<T> = (manager: EntityManager) => Promise<T>;

// Runs work in one transaction. Storage failures become ServiceUnavailableError.
export class Transactions {
  constructor(private readonly database: Database) {}

  /** Every query inside sees the same moment. */
  read<T>(work: Work<T>): Promise<T> {
    return this.run((source) => source.transaction('REPEATABLE READ', work));
  }

  write<T>(work: Work<T>): Promise<T> {
    return this.run((source) => source.transaction(work));
  }

  private async run<T>(work: (source: DataSource) => Promise<T>): Promise<T> {
    let source: DataSource;
    try {
      source = await this.database.connect();
    } catch (error) {
      throw toServiceUnavailable(error);
    }
    try {
      return await work(source);
    } catch (error) {
      throw isStorageFailure(error) ? toServiceUnavailable(error) : error;
    }
  }
}

// The driver reports a lost connection with a plain error or one that has a code.
// Everything a use case throws is a class of its own.
function isStorageFailure(error: unknown): boolean {
  if (error instanceof TypeORMError) return true;
  return error instanceof Error && ('code' in error || error.constructor === Error);
}
