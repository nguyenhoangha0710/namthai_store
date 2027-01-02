import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router';
import { ApiError, hasCode, isUnknownOutcome } from '../../shared/api/errors.ts';
import { PRIVATE } from '../../shared/api/query.ts';
import type { ItemConflict, PriceChanged, TicketSummary } from '../../shared/api/schema';
import { session } from '../auth/session.ts';
import { useAccount } from '../auth/session-context.tsx';
import type { PurchaseItem } from '../cart/selection.ts';
import { productsKey } from '../catalog/queries.ts';
import { CheckoutDialog } from './checkout-dialog.tsx';
import {
  type Attempt,
  type PriceChange,
  purchaseReducer,
  type PurchaseSource,
} from './purchase.ts';

export type CheckoutRequest = {
  readonly source: PurchaseSource;
  readonly items: readonly PurchaseItem[];
  readonly changes: readonly PriceChange[];
  /** Goods ran out or left sale. The page that asked knows best how to show it. */
  readonly onRefused: (conflict: ItemConflict) => void;
};

const CheckoutContext = createContext<((request: CheckoutRequest) => void) | undefined>(undefined);

/**
 * Holds the one purchase in progress, above the pages. An attempt whose answer was lost
 * stays here while the customer looks around, and ends with the session.
 */
export function CheckoutProvider({ children }: { readonly children: ReactNode }) {
  const [purchase, dispatch] = useReducer(purchaseReducer, undefined);
  const [open, setOpen] = useState(false);
  const alive = useRef(true);
  const onRefused = useRef<CheckoutRequest['onRefused']>(undefined);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const accountId = useAccount()?.accountId;

  // The provider lives as long as the session. An answer that comes later is not for this person.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const start = useCallback(({ source, items, changes, ...request }: CheckoutRequest) => {
    onRefused.current = request.onRefused;
    dispatch({ type: 'start', order: { source, items }, changes });
    setOpen(true);
  }, []);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [PRIVATE, accountId] });
    void queryClient.invalidateQueries({ queryKey: productsKey });
  };

  const finish = () => {
    setOpen(false);
    dispatch({ type: 'end' });
  };

  const send = async ({ key, body }: Attempt) => {
    try {
      const ticket = await session.send<TicketSummary>('/tickets', {
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': key },
      });
      if (!alive.current) return;
      finish();
      refresh();
      await navigate(`/phieu-cua-toi/${ticket.ticketId}`, { state: { justPlaced: true } });
    } catch (error) {
      if (!alive.current) return;
      if (isUnknownOutcome(error)) return dispatch({ type: 'answer-lost' });
      refresh();
      if (hasCode(error, 'PRICE_CHANGED')) {
        const { changes } = error.body as PriceChanged;
        return dispatch({ type: 'price-changed', changes });
      }
      if (hasCode(error, 'INSUFFICIENT_STOCK') || hasCode(error, 'SKU_UNAVAILABLE')) {
        finish();
        return onRefused.current?.(error.body as ItemConflict);
      }
      dispatch({ type: 'failed', error: explain(error) });
    }
  };

  const confirm = () => {
    const event = { type: 'confirm', key: crypto.randomUUID() } as const;
    const next = purchaseReducer(purchase, event);
    dispatch(event);
    if (next?.step === 'sending') void send(next.attempt);
  };

  const retry = () => {
    if (purchase?.step !== 'unknown') return;
    dispatch({ type: 'retry' });
    void send(purchase.attempt);
  };

  const close = () => {
    setOpen(false);
    if (purchase?.step === 'review') dispatch({ type: 'end' });
  };

  return (
    <CheckoutContext value={start}>
      {children}
      {open && purchase && (
        <CheckoutDialog purchase={purchase} onConfirm={confirm} onRetry={retry} onClose={close} />
      )}
    </CheckoutContext>
  );
}

export function useCheckout(): (request: CheckoutRequest) => void {
  const start = useContext(CheckoutContext);
  if (!start) throw new Error('useCheckout needs a CheckoutProvider');
  return start;
}

function explain(error: unknown): string {
  if (hasCode(error, 'IDEMPOTENCY_CONFLICT')) {
    return 'Lần đặt này không khớp với lần trước. Xem Phiếu của tôi trước khi đặt lại.';
  }
  if (error instanceof ApiError && error.status === 422) {
    return 'Số lượng hoặc sản phẩm không hợp lệ. Quay lại kiểm tra rồi đặt lại.';
  }
  return 'Chưa đặt được. Quay lại kiểm tra rồi đặt lại.';
}
