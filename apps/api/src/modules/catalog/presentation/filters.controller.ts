import { Controller, Get } from '@nestjs/common';
import { unavailable } from '../../../http/api-error';
import { ServiceUnavailableError } from '../../../shared/service-unavailable';
import { GetFilters } from '../application/get-filters';
import type { Taxonomy } from '../application/ports/taxonomy-reader';

@Controller('api/v1/catalog/filters')
export class FiltersController {
  constructor(private readonly getFilters: GetFilters) {}

  @Get()
  async filters(): Promise<Taxonomy> {
    try {
      return await this.getFilters.execute();
    } catch (error) {
      if (error instanceof ServiceUnavailableError) throw unavailable();
      throw error;
    }
  }
}
