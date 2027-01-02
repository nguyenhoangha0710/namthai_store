import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './errors.ts';

/** First part of every key that belongs to one account: [PRIVATE, accountId, ...]. */
export const PRIVATE = 'private';
/** First part of every key that anyone may read. */
export const PUBLIC = 'public';

const MAX_RETRIES = 2;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => failures < MAX_RETRIES && mayHeal(error),
        // Admin idle time must only move when the admin does something (IDN-Q3).
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      // A write goes out once per click.
      mutations: { retry: false },
    },
  });
}

const mayHeal = (error: unknown): boolean => !(error instanceof ApiError) || error.status >= 500;
