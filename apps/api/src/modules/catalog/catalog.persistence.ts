import type { EntityManager } from 'typeorm';
import type { OfferKeeper } from './application/ports/offer-reader';
import type { PictureStore } from './application/ports/picture-store';
import type { ProductReader } from './application/ports/product-reader';
import type { SkuDirectory } from './application/ports/sku-directory';
import { ProductEditor } from './application/product-editor';
import { TypeOrmOfferReader } from './infrastructure/typeorm/typeorm-offer-reader';
import { TypeOrmPictureStore } from './infrastructure/typeorm/typeorm-picture-store';
import { TypeOrmProductReader } from './infrastructure/typeorm/typeorm-product-reader';
import { TypeOrmProductStore } from './infrastructure/typeorm/typeorm-product-store';
import { TypeOrmSkuDirectory } from './infrastructure/typeorm/typeorm-sku-directory';

// Lets a shared use case run Catalog inside its own transaction without seeing the tables.
export const catalogReader = (manager: EntityManager): ProductReader =>
  new TypeOrmProductReader(manager);
export const catalogEditor = (manager: EntityManager): ProductEditor =>
  new ProductEditor(new TypeOrmProductStore(manager));
export const catalogPictures = (manager: EntityManager): PictureStore =>
  new TypeOrmPictureStore(manager);
export const catalogSkus = (manager: EntityManager): SkuDirectory =>
  new TypeOrmSkuDirectory(manager);
export const catalogOffers = (manager: EntityManager): OfferKeeper =>
  new TypeOrmOfferReader(manager);
