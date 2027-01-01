import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { Transactions } from '../../database/transactions';
import { IdentityModule } from '../../modules/identity/identity.module';
import { useCase } from '../../shared/use-case';
import { TypeOrmShoppingUnitOfWork } from './infrastructure/typeorm/typeorm-shopping-unit-of-work';
import { MyCart } from './my-cart';
import { CartController } from './presentation/cart.controller';

// Combines Cart with Catalog and Inventory, which never call each other (ADR-002).
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [CartController],
  providers: [
    useCase(TypeOrmShoppingUnitOfWork, [Transactions]),
    useCase(MyCart, [TypeOrmShoppingUnitOfWork]),
  ],
})
export class ShoppingModule {}
