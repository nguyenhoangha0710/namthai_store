import type { EntityManager } from 'typeorm';
import { CheckOutCart } from './application/check-out-cart';
import { EditCart } from './application/edit-cart';
import type { CartReader } from './application/ports/cart-store';
import type { SkuSupply } from './application/ports/sku-supply';
import { TypeOrmCartStore } from './infrastructure/typeorm/typeorm-cart-store';

// Lets a shared use case run Cart inside its own transaction without seeing the tables.
export const cartReader = (manager: EntityManager): CartReader => new TypeOrmCartStore(manager);
export const cartEditor = (manager: EntityManager, supply: SkuSupply): EditCart =>
  new EditCart(new TypeOrmCartStore(manager), supply);
export const cartCheckout = (manager: EntityManager): CheckOutCart =>
  new CheckOutCart(new TypeOrmCartStore(manager));
