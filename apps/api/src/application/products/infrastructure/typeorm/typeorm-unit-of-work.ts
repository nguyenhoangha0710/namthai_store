import { type DataSource, type EntityManager, TypeORMError } from 'typeorm';
import type { Database } from '../../../../database/database';
import { toServiceUnavailable } from '../../../../database/storage-failure';
import { catalogEditor, catalogReader } from '../../../../modules/catalog/catalog.persistence';
import { inventoryStock } from '../../../../modules/inventory/inventory.persistence';
import type { ReadScope, UnitOfWork, WriteScope } from '../../ports/unit-of-work';

export class TypeOrmUnitOfWork implements UnitOfWork {
  constructor(private readonly database: Database) {}

  // Without one snapshot, a SKU stopped between two queries would leave a product without SKUs.
  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T> {
    return this.run((source) =>
      source.transaction('REPEATABLE READ', async (manager) => work(bind(manager))),
    );
  }

  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T> {
    return this.run((source) => source.transaction((manager) => work(bind(manager))));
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

// Each scope writes through the manager of one transaction (ADR-007).
function bind(manager: EntityManager): WriteScope {
  return {
    products: catalogReader(manager),
    catalog: catalogEditor(manager),
    stock: inventoryStock(manager),
  };
}

// The driver reports a lost connection with a plain error or one that has a code.
// Everything a use case throws is a class of its own.
function isStorageFailure(error: unknown): boolean {
  if (error instanceof TypeORMError) return true;
  return error instanceof Error && ('code' in error || error.constructor === Error);
}
