import type { Taxonomy, TaxonomyReader } from './ports/taxonomy-reader';

export class GetFilters {
  constructor(private readonly taxonomy: TaxonomyReader) {}

  execute(): Promise<Taxonomy> {
    return this.taxonomy.read();
  }
}
