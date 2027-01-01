import { Module } from '@nestjs/common';
import { Database } from '../../database/database';
import { DatabaseModule } from '../../database/database.module';
import { useCase } from '../../shared/use-case';
import { GetFilters } from './application/get-filters';
import { TypeOrmTaxonomyReader } from './infrastructure/typeorm/typeorm-taxonomy-reader';
import { FiltersController } from './presentation/filters.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [FiltersController],
  providers: [
    useCase(TypeOrmTaxonomyReader, [Database]),
    useCase(GetFilters, [TypeOrmTaxonomyReader]),
  ],
})
export class CatalogModule {}
