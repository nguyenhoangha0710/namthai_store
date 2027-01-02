import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PRIVATE } from '../../shared/api/query.ts';
import type { AddLine, Cart } from '../../shared/api/schema';
import { session } from '../auth/session.ts';
import { useAccount } from '../auth/session-context.tsx';

export const cartKey = (accountId: number | undefined) => [PRIVATE, accountId, 'cart'] as const;

export function useCart() {
  const account = useAccount();
  return useQuery({
    queryKey: cartKey(account?.accountId),
    queryFn: ({ signal }) => session.send<Cart>('/cart', { signal }),
    enabled: account?.role === 'CUSTOMER',
  });
}

/** Every cart command answers with the whole new cart. */
function useCartCommand<Input>(send: (input: Input) => Promise<Cart>) {
  const queryClient = useQueryClient();
  const key = cartKey(useAccount()?.accountId);
  return useMutation({
    mutationFn: send,
    onSuccess: (cart) => queryClient.setQueryData(key, cart),
    // A refusal means stock or status moved. A lost answer means the cart may have moved.
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export const useAddToCart = () =>
  useCartCommand((body: AddLine) => session.send<Cart>('/cart/items', { method: 'POST', body }));

type NewQuantity = { readonly skuId: number; readonly quantity: number };

export const useSetQuantity = () =>
  useCartCommand(({ skuId, quantity }: NewQuantity) =>
    session.send<Cart>(`/cart/items/${skuId}`, { method: 'PUT', body: { quantity } }),
  );

export const useRemoveLine = () =>
  useCartCommand((skuId: number) =>
    session.send<Cart>(`/cart/items/${skuId}`, { method: 'DELETE' }),
  );
