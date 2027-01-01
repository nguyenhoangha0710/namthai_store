import type { Database } from '../../../../database/database';
import { toServiceUnavailable } from '../../../../database/storage-failure';
import type { Taxonomy, TaxonomyReader } from '../../application/ports/taxonomy-reader';

type CategoryRow = {
  readonly id: string;
  readonly parent_id: string | null;
  readonly name: string;
};
type SportRow = { readonly id: string; readonly name: string };

export class TypeOrmTaxonomyReader implements TaxonomyReader {
  constructor(private readonly database: Database) {}

  async read(): Promise<Taxonomy> {
    try {
      const source = await this.database.connect();
      const [categories, sports] = await Promise.all([
        source.query<CategoryRow[]>('SELECT id, parent_id, name FROM categories ORDER BY id'),
        source.query<SportRow[]>('SELECT id, name FROM sports ORDER BY id'),
      ]);
      return {
        categories: categories.map(({ id, parent_id, name }) => ({
          categoryId: Number(id),
          parentId: parent_id === null ? null : Number(parent_id),
          name,
        })),
        sports: sports.map(({ id, name }) => ({ sportId: Number(id), name })),
      };
    } catch (error) {
      throw toServiceUnavailable(error);
    }
  }
}
