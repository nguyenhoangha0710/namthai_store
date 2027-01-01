import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { Transactions } from '../../database/transactions';
import { IdentityModule } from '../../modules/identity/identity.module';
import { useCase } from '../../shared/use-case';
import { AdjustStock } from './adjust-stock';
import { TypeOrmStockUnitOfWork } from './infrastructure/typeorm/typeorm-stock-unit-of-work';
import { StockController } from './presentation/stock.controller';
import { ViewStock } from './view-stock';

// Combines SKU names from Catalog with balances from Inventory (ADR-002).
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [StockController],
  providers: [
    useCase(TypeOrmStockUnitOfWork, [Transactions]),
    useCase(ViewStock, [TypeOrmStockUnitOfWork]),
    useCase(AdjustStock, [TypeOrmStockUnitOfWork]),
  ],
})
export class StockModule {}
