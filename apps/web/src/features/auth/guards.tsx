import { Navigate, Outlet, useLocation } from 'react-router';
import type { Account } from '../../shared/api/schema';
import { Button, ButtonLink } from '../../shared/ui/button.tsx';
import { Loading, Message } from '../../shared/ui/message.tsx';
import { session } from './session.ts';
import { useSession } from './session-context.tsx';
import { loginPath } from './next-page.ts';

const REFUSAL: Record<Account['role'], { readonly title: string; readonly text: string }> = {
  ADMIN: {
    title: 'Bạn không vào được trang này',
    text: 'Trang này chỉ dành cho quản trị viên của shop.',
  },
  CUSTOMER: {
    title: 'Bạn không vào được trang này',
    text: 'Trang này dành cho tài khoản khách. Tài khoản quản trị không mua hàng.',
  },
};

/** Hides pages by role for convenience. The server checks every call again (ADR-006). */
export function RequireRole({ role }: { readonly role: Account['role'] }) {
  const state = useSession();
  const { pathname, search } = useLocation();
  if (state.status === 'restoring') return <Loading />;
  if (state.status === 'unavailable') return <SessionUnavailable />;
  if (state.status === 'guest') return <Navigate to={loginPath(pathname + search)} replace />;
  if (state.account.role !== role) return <WrongRole role={role} />;
  return <Outlet />;
}

function WrongRole({ role }: { readonly role: Account['role'] }) {
  return (
    <Message page {...REFUSAL[role]}>
      <ButtonLink to="/">Về Trang chủ</ButtonLink>
    </Message>
  );
}

function SessionUnavailable() {
  return (
    <Message page title="Chưa kết nối được" text="Chưa đọc được phiên đăng nhập của bạn.">
      <Button onClick={() => void session.restore()}>Thử lại</Button>
    </Message>
  );
}
