export type Taxonomy = {
  readonly categories: readonly {
    readonly categoryId: number;
    readonly parentId: number | null;
    readonly name: string;
  }[];
  readonly sports: readonly { readonly sportId: number; readonly name: string }[];
};

export interface TaxonomyReader {
  /** Ordered by id. Throws ServiceUnavailableError when storage fails. */
  read(): Promise<Taxonomy>;
}
