import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { request, toQuery } from '../../shared/api/http.ts';
import { PUBLIC } from '../../shared/api/query.ts';
import type { Product, Products, Taxonomy } from '../../shared/api/schema';

export type ProductFilter = {
  readonly q?: string;
  readonly categoryId?: number;
  readonly sportId?: number;
  readonly maxPrice?: number;
  readonly page?: number;
  readonly limit?: number;
};

export const productsKey = [PUBLIC, 'products'] as const;

/** Categories and sports only change with a migration, so one read per visit is enough. */
export function useTaxonomy() {
  return useQuery({
    queryKey: [PUBLIC, 'taxonomy'],
    queryFn: ({ signal }) => request<Taxonomy>('/catalog/filters', { signal }),
    staleTime: Infinity,
  });
}

export function useProducts(filter: ProductFilter) {
  return useQuery({
    queryKey: [...productsKey, filter],
    queryFn: ({ signal }) => request<Products>(`/products${toQuery(filter)}`, { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(productId: number | undefined) {
  return useQuery({
    queryKey: [...productsKey, 'detail', productId],
    queryFn: ({ signal }) => request<Product>(`/products/${productId}`, { signal }),
    enabled: productId !== undefined,
  });
}
