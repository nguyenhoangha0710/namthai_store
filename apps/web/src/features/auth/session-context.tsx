import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
} from 'react';
import type { Account } from '../../shared/api/schema';
import { PRIVATE } from '../../shared/api/query.ts';
import { session, type SessionState } from './session.ts';

const SessionContext = createContext<SessionState | undefined>(undefined);

export function SessionProvider({ children }: { readonly children: ReactNode }) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const queryClient = useQueryClient();
  const accountId = state.status === 'signed-in' ? state.account.accountId : undefined;

  useEffect(() => {
    void session.restore();
    window.addEventListener('storage', session.onStorage);
    return () => window.removeEventListener('storage', session.onStorage);
  }, []);

  // Leaving an account drops everything that belonged to it, including answers still on the way.
  useLayoutEffect(
    () => () => {
      if (accountId === undefined) return;
      const left = { queryKey: [PRIVATE, accountId] };
      void queryClient.cancelQueries(left);
      queryClient.removeQueries(left);
    },
    [accountId, queryClient],
  );

  return <SessionContext value={state}>{children}</SessionContext>;
}

export function useSession(): SessionState {
  const state = useContext(SessionContext);
  if (!state) throw new Error('useSession needs a SessionProvider');
  return state;
}

/** The signed-in account, or undefined for guests and while the session is being restored. */
export function useAccount(): Account | undefined {
  const state = useSession();
  return state.status === 'signed-in' ? state.account : undefined;
}
