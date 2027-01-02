import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toQuery } from '../../shared/api/http.ts';
import { PRIVATE } from '../../shared/api/query.ts';
import type { CancelledTicket, Ticket, TicketPage } from '../../shared/api/schema';
import { session } from '../auth/session.ts';
import { useAccount } from '../auth/session-context.tsx';
import { productsKey } from '../catalog/queries.ts';

const ticketsKey = (accountId: number | undefined) => [PRIVATE, accountId, 'tickets'] as const;

export function useMyTickets(page: number) {
  const key = ticketsKey(useAccount()?.accountId);
  return useQuery({
    queryKey: [...key, 'list', page],
    queryFn: ({ signal }) => session.send<TicketPage>(`/tickets${toQuery({ page })}`, { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useMyTicket(ticketId: number | undefined) {
  const key = ticketsKey(useAccount()?.accountId);
  return useQuery({
    queryKey: [...key, 'detail', ticketId],
    queryFn: ({ signal }) => session.send<Ticket>(`/tickets/${ticketId}`, { signal }),
    enabled: ticketId !== undefined,
  });
}

export function useCancelTicket(ticketId: number) {
  const queryClient = useQueryClient();
  const key = ticketsKey(useAccount()?.accountId);
  return useMutation({
    mutationFn: () =>
      session.send<CancelledTicket>(`/tickets/${ticketId}/cancellations`, { method: 'POST' }),
    // Even a refusal or a lost answer can mean the ticket has moved on.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: productsKey }),
      ]),
  });
}
