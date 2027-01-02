import { Outlet, ScrollRestoration } from 'react-router';
import { useAccount } from '../features/auth/session-context.tsx';
import { CheckoutProvider } from '../features/checkout/checkout-provider.tsx';

/** A new account starts with fresh pages: no ticks, no drafts, no purchase from the last one. */
export function AccountBoundary() {
  const accountId = useAccount()?.accountId;
  return (
    <CheckoutProvider key={accountId ?? 'guest'}>
      <Outlet />
      <ScrollRestoration />
    </CheckoutProvider>
  );
}
