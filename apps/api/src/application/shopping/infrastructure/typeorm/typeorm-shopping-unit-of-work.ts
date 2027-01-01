import type { EntityManager } from 'typeorm';
import type { Transactions } from '../../../../database/transactions';
import { cartEditor, cartReader } from '../../../../modules/cart/cart.persistence';
import { catalogOffers } from '../../../../modules/catalog/catalog.persistence';
import { inventoryStock } from '../../../../modules/inventory/inventory.persistence';
import type { ReadScope, UnitOfWork, WriteScope } from '../../ports/unit-of-work';
import { ShopSupply } from '../../shop-supply';

export class TypeOrmShoppingUnitOfWork implements UnitOfWork {
  constructor(private readonly transactions: Transactions) {}

  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T> {
    return this.transactions.read(async (manager) => work(bind(manager)));
  }

  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T> {
    return this.transactions.write(async (manager) => work(bind(manager)));
  }
}

function bind(manager: EntityManager): WriteScope {
  const offers = catalogOffers(manager);
  const stock = inventoryStock(manager);
  return {
    carts: cartReader(manager),
    offers,
    stock,
    editor: cartEditor(manager, new ShopSupply(offers, stock)),
  };
}
