import type { EntityManager } from 'typeorm';
import type { Transactions } from '../../../../database/transactions';
import {
  catalogEditor,
  catalogPictures,
  catalogReader,
} from '../../../../modules/catalog/catalog.persistence';
import { inventoryStock } from '../../../../modules/inventory/inventory.persistence';
import type { ReadScope, UnitOfWork, WriteScope } from '../../ports/unit-of-work';

export class TypeOrmUnitOfWork implements UnitOfWork {
  constructor(private readonly transactions: Transactions) {}

  // Without one snapshot, a SKU stopped between two queries would leave a product without SKUs.
  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T> {
    return this.transactions.read(async (manager) => work(bind(manager)));
  }

  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T> {
    return this.transactions.write(async (manager) => work(bind(manager)));
  }
}

// Each scope writes through the manager of one transaction (ADR-007).
function bind(manager: EntityManager): WriteScope {
  return {
    products: catalogReader(manager),
    pictures: catalogPictures(manager),
    catalog: catalogEditor(manager),
    stock: inventoryStock(manager),
  };
}
