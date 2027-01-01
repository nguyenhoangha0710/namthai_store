import type { Transactions } from '../../../../database/transactions';
import { cartCheckout } from '../../../../modules/cart/cart.persistence';
import { catalogOffers } from '../../../../modules/catalog/catalog.persistence';
import { accountDirectory } from '../../../../modules/identity/identity.persistence';
import { inventoryMover } from '../../../../modules/inventory/inventory.persistence';
import { ticketReader, ticketStore } from '../../../../modules/orders/orders.persistence';
import type { ReadScope, UnitOfWork, WriteScope } from '../../ports/unit-of-work';

export class TypeOrmOrderingUnitOfWork implements UnitOfWork {
  constructor(private readonly transactions: Transactions) {}

  read<T>(work: (scope: ReadScope) => Promise<T>): Promise<T> {
    return this.transactions.read(async (manager) =>
      work({ tickets: ticketReader(manager), accounts: accountDirectory(manager) }),
    );
  }

  write<T>(work: (scope: WriteScope) => Promise<T>): Promise<T> {
    return this.transactions.writeRetrying(async (manager) =>
      work({
        tickets: ticketStore(manager),
        offers: catalogOffers(manager),
        goods: inventoryMover(manager),
        cart: cartCheckout(manager),
      }),
    );
  }
}
