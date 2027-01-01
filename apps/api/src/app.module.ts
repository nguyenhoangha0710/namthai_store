import { Module } from '@nestjs/common';
import { ProductsModule } from './application/products/products.module';
import { ShoppingModule } from './application/shopping/shopping.module';
import { StockModule } from './application/stock/stock.module';
import { HealthController } from './health.controller';
import { CatalogModule } from './modules/catalog/catalog.module';
import { IdentityModule } from './modules/identity/identity.module';

@Module({
  imports: [IdentityModule, CatalogModule, ProductsModule, StockModule, ShoppingModule],
  controllers: [HealthController],
})
export class AppModule {}
