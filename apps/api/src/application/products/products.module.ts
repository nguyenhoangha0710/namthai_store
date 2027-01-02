import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { Transactions } from '../../database/transactions';
import { IdentityModule } from '../../modules/identity/identity.module';
import { useCase } from '../../shared/use-case';
import { BrowseCatalog, BrowseShop } from './browse-products';
import { TypeOrmUnitOfWork } from './infrastructure/typeorm/typeorm-unit-of-work';
import { KeepPictures } from './keep-pictures';
import { ManageProducts } from './manage-products';
import { ManageSkus } from './manage-skus';
import { AdminImagesController } from './presentation/admin-images.controller';
import { AdminProductsController } from './presentation/admin-products.controller';
import { AdminSkusController } from './presentation/admin-skus.controller';
import { ProductsController } from './presentation/products.controller';
import { UploadedImagesController } from './presentation/uploaded-images.controller';

// Combines Catalog and Inventory, which never call each other (ADR-002).
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [
    ProductsController,
    UploadedImagesController,
    AdminProductsController,
    AdminSkusController,
    AdminImagesController,
  ],
  providers: [
    useCase(TypeOrmUnitOfWork, [Transactions]),
    useCase(BrowseShop, [TypeOrmUnitOfWork]),
    useCase(BrowseCatalog, [TypeOrmUnitOfWork]),
    useCase(ManageProducts, [TypeOrmUnitOfWork]),
    useCase(ManageSkus, [TypeOrmUnitOfWork]),
    useCase(KeepPictures, [TypeOrmUnitOfWork]),
  ],
})
export class ProductsModule {}
