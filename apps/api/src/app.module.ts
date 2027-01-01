import { Module } from '@nestjs/common';
import { ProductsModule } from './application/products/products.module';
import { HealthController } from './health.controller';
import { CatalogModule } from './modules/catalog/catalog.module';
import { IdentityModule } from './modules/identity/identity.module';

@Module({
  imports: [IdentityModule, CatalogModule, ProductsModule],
  controllers: [HealthController],
})
export class AppModule {}
