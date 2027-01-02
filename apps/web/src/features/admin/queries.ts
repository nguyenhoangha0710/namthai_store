import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toQuery } from '../../shared/api/http.ts';
import { PRIVATE, PUBLIC } from '../../shared/api/query.ts';
import type {
  Adjustment,
  AdjustInput,
  AdminProduct,
  AdminProducts,
  AdminSku,
  AdminTicket,
  CompletedTicket,
  InventoryPage,
  NewProduct,
  ProductPatch,
  RejectedTicket,
  Sales,
  SkuInput,
  SkuPatch,
  TicketPage,
  TicketListItem,
} from '../../shared/api/schema';
import { session } from '../auth/session.ts';
import { useAccount } from '../auth/session-context.tsx';

// Every read here follows a click, so none is marked as a background load (CAT-Q13).
function useAdminQuery<T>(key: readonly unknown[], path: string, enabled = true) {
  const accountId = useAccount()?.accountId;
  return useQuery({
    queryKey: [PRIVATE, accountId, 'admin', ...key],
    queryFn: ({ signal }) => session.send<T>(`/admin${path}`, { signal }),
    enabled,
  });
}

/** Lists keep the old rows on screen while the next page or filter loads. */
function useAdminList<T>(key: string, path: string) {
  const accountId = useAccount()?.accountId;
  return useQuery({
    queryKey: [PRIVATE, accountId, 'admin', key, 'list', path],
    queryFn: ({ signal }) => session.send<T>(`/admin${path}`, { signal }),
    placeholderData: keepPreviousData,
  });
}

/**
 * One admin command. Whatever the answer, the screens read the server again, because a refusal
 * or a lost answer can also mean that something moved.
 */
function useAdminCommand<Input, Output>(send: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  const accountId = useAccount()?.accountId;
  return useMutation({
    mutationFn: send,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [PRIVATE, accountId, 'admin'] }),
        queryClient.invalidateQueries({ queryKey: [PUBLIC, 'products'] }),
      ]),
  });
}

export type TicketStatus = TicketListItem['status'];
type TicketFilter = { readonly status: TicketStatus; readonly page: number };

export const useAdminTickets = (filter: TicketFilter) =>
  useAdminList<TicketPage>('tickets', `/tickets${toQuery(filter)}`);

export const useAdminTicket = (ticketId: number) =>
  useAdminQuery<AdminTicket>(['tickets', 'detail', ticketId], `/tickets/${ticketId}`);

export const useConfirmTicket = (ticketId: number) =>
  useAdminCommand(() =>
    session.send<CompletedTicket>(`/admin/tickets/${ticketId}/confirmations`, { method: 'POST' }),
  );

export const useRejectTicket = (ticketId: number) =>
  useAdminCommand((reason: string) =>
    session.send<RejectedTicket>(`/admin/tickets/${ticketId}/rejections`, {
      method: 'POST',
      body: { reason },
    }),
  );

export type SaleStatus = AdminProduct['status'];
type ProductFilter = {
  readonly q?: string;
  readonly categoryId?: number;
  readonly status?: SaleStatus;
  readonly page: number;
};

export const useAdminProducts = (filter: ProductFilter) =>
  useAdminList<AdminProducts>('products', `/products${toQuery(filter)}`);

export const useAdminProduct = (productId: number) =>
  useAdminQuery<AdminProduct>(['products', 'detail', productId], `/products/${productId}`);

export const useCreateProduct = () =>
  useAdminCommand((body: NewProduct) =>
    session.send<AdminProduct>('/admin/products', { method: 'POST', body }),
  );

export const useUpdateProduct = (productId: number) =>
  useAdminCommand((body: ProductPatch) =>
    session.send<AdminProduct>(`/admin/products/${productId}`, { method: 'PATCH', body }),
  );

/** Leaves the cache alone: the page moves to the list, which loads again by itself. */
export const useDeleteProduct = (productId: number) =>
  useMutation({
    mutationFn: () => session.send<void>(`/admin/products/${productId}`, { method: 'DELETE' }),
  });

export type SkuForm = Required<SkuInput>;

/** Creates a SKU, or changes one when it has an id. */
export const useSaveSku = (productId: number, skuId: number | undefined) =>
  useAdminCommand((body: SkuForm) =>
    skuId === undefined
      ? session.send<AdminSku>(`/admin/products/${productId}/skus`, { method: 'POST', body })
      : session.send<AdminSku>(`/admin/skus/${skuId}`, {
          method: 'PATCH',
          body: body satisfies SkuPatch,
        }),
  );

export const useDeleteSku = () =>
  useAdminCommand((skuId: number) =>
    session.send<void>(`/admin/skus/${skuId}`, { method: 'DELETE' }),
  );

type StockFilter = { readonly code?: string; readonly q?: string; readonly page: number };

export const useInventory = (filter: StockFilter) =>
  useAdminList<InventoryPage>('inventory', `/inventory${toQuery(filter)}`);

export const useAdjustStock = (skuId: number) =>
  useAdminCommand((body: AdjustInput) =>
    session.send<Adjustment>(`/admin/inventory/${skuId}/adjustments`, { method: 'POST', body }),
  );

type Period = { readonly fromDate: string; readonly toDate: string };

export const useSales = (period: Period, enabled: boolean) =>
  useAdminQuery<Sales>(['sales', period], `/reports/sales${toQuery(period)}`, enabled);
