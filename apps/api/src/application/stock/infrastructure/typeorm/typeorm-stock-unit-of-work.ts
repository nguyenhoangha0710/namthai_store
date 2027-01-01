import type { EntityManager } from 'typeorm';
import type { Transactions } from '../../../../database/transactions';
import { catalogSkus } from '../../../../modules/catalog/catalog.persistence';
import {
  inventoryAdjuster,
  inventoryStock,
} from '../../../../modules/inventory/inventory.persistence';
import type { ReadScope, UnitOfWork, WriteScope } from '../../ports/unit-of-work';

export class TypeOrmStockUnitOfWork implements UnitOfWork {
  constructor(private readonly transactions: Transactions) {}

  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T> {
    return this.transactions.read(async (manager) => work(bind(manager)));
  }

  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T> {
    return this.transactions.write(async (manager) => work(bind(manager)));
  }
}

function bind(manager: EntityManager): WriteScope {
  return {
    skus: catalogSkus(manager),
    stock: inventoryStock(manager),
    inventory: inventoryAdjuster(manager),
  };
}
