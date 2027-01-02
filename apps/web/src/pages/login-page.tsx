import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { pageAfterLogin } from '../features/auth/next-page.ts';
import { session } from '../features/auth/session.ts';
import { useSession } from '../features/auth/session-context.tsx';
import { explainAccountError, readCredentials } from '../features/auth/account-form.ts';
import type { Credentials } from '../shared/api/schema';
import { Button } from '../shared/ui/button.tsx';
import { TextField } from '../shared/ui/field.tsx';
import { Loading } from '../shared/ui/message.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

export function LoginPage() {
  usePageTitle('Đăng nhập');
  const [params] = useSearchParams();
  const state = useSession();
  const login = useMutation({
    mutationFn: (credentials: Credentials) => session.signIn(credentials),
  });
  const next = params.get('next');

  if (state.status === 'restoring') return <Loading />;
  if (state.status === 'signed-in') {
    return <Navigate to={pageAfterLogin(next, state.account.role)} replace />;
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    login.mutate(readCredentials(event.currentTarget));
  };
  const problem = explainAccountError(login.error);

  return (
    <div className="container account">
      <h1>Đăng nhập</h1>
      <p className="muted">Đăng nhập để thêm vào giỏ hoặc đặt mua.</p>
      {problem.general && (
        <Notice title="Chưa đăng nhập được" tone="bad">
          {problem.general}
        </Notice>
      )}
      <form onSubmit={submit}>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="ten@tenmien.vn"
          required
          error={problem.email}
        />
        <TextField
          label="Mật khẩu"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Nhập mật khẩu"
          required
          error={problem.password}
        />
        <Button type="submit" wide disabled={login.isPending}>
          {login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </Button>
      </form>
      <p>
        Chưa có tài khoản?{' '}
        <Link to={{ pathname: '/dang-ky', search: params.toString() }}>Đăng ký</Link>
      </p>
    </div>
  );
}
