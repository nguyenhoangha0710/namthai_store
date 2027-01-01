import { type DataSource, type EntityManager, TypeORMError } from 'typeorm';
import type { Database } from './database';
import { driverError, toServiceUnavailable } from './storage-failure';

const MAX_ATTEMPTS = 3;
// PostgreSQL already undid the transaction when it reports one of these.
const UNDONE = new Set(['40P01', '40001']);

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

  /** Like write, but starts over when two transactions blocked each other (ORD-Q8). */
  writeRetrying<T>(work: Work<T>): Promise<T> {
    return this.run(async (source) => {
      for (let attempt = 1; ; attempt += 1) {
        try {
          return await source.transaction(work);
        } catch (error) {
          const undone = UNDONE.has(driverError(error).code ?? '');
          if (!undone || attempt === MAX_ATTEMPTS) throw error;
        }
      }
    });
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
