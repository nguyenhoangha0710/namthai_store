import type { EntityManager } from 'typeorm';
import { ProductEditor } from './application/product-editor';
import type { ProductReader } from './application/ports/product-reader';
import { TypeOrmProductReader } from './infrastructure/typeorm/typeorm-product-reader';
import { TypeOrmProductStore } from './infrastructure/typeorm/typeorm-product-store';

// Lets a shared use case run Catalog inside its own transaction without seeing the tables.
export const catalogReader = (manager: EntityManager): ProductReader =>
  new TypeOrmProductReader(manager);
export const catalogEditor = (manager: EntityManager): ProductEditor =>
  new ProductEditor(new TypeOrmProductStore(manager));
