import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import {
  explainAccountError,
  isPasswordLongEnough,
  MIN_PASSWORD,
  readCredentials,
} from '../features/auth/account-form.ts';
import { pageAfterLogin } from '../features/auth/next-page.ts';
import { session } from '../features/auth/session.ts';
import { useSession } from '../features/auth/session-context.tsx';
import { request } from '../shared/api/http.ts';
import type { Credentials, RegisteredCustomer } from '../shared/api/schema';
import { Button, ButtonLink } from '../shared/ui/button.tsx';
import { TextField } from '../shared/ui/field.tsx';
import { Loading, Message } from '../shared/ui/message.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

/** Creates the account, then signs in with the same details so they are typed once. */
async function registerAndSignIn(credentials: Credentials): Promise<{ signedIn: boolean }> {
  await request<RegisteredCustomer>('/accounts', { method: 'POST', body: credentials });
  try {
    await session.signIn(credentials);
    return { signedIn: true };
  } catch {
    return { signedIn: false };
  }
}

export function RegisterPage() {
  usePageTitle('Đăng ký');
  const [params] = useSearchParams();
  const state = useSession();
  const [tooShort, setTooShort] = useState(false);
  const register = useMutation({ mutationFn: registerAndSignIn });
  const loginLink = { pathname: '/dang-nhap', search: params.toString() };

  if (state.status === 'restoring') return <Loading />;
  if (state.status === 'signed-in') {
    return <Navigate to={pageAfterLogin(params.get('next'), state.account.role)} replace />;
  }
  if (register.data?.signedIn === false) {
    return (
      <Message page title="Đã tạo tài khoản" text="Đăng nhập bằng email và mật khẩu vừa tạo.">
        <ButtonLink to={loginLink}>Đăng nhập</ButtonLink>
      </Message>
    );
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const credentials = readCredentials(event.currentTarget);
    const longEnough = isPasswordLongEnough(credentials.password);
    setTooShort(!longEnough);
    if (longEnough) register.mutate(credentials);
  };
  const problem = explainAccountError(register.error);
  const passwordRule = `Ít nhất ${MIN_PASSWORD} ký tự`;

  return (
    <div className="container account">
      <h1>Đăng ký</h1>
      {problem.general && (
        <Notice title="Chưa tạo được tài khoản" tone="bad">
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
          maxLength={254}
          required
          error={problem.email}
        />
        <TextField
          label="Mật khẩu"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint={passwordRule}
          error={tooShort ? `Mật khẩu cần ${passwordRule.toLowerCase()}.` : problem.password}
        />
        <Button type="submit" wide disabled={register.isPending}>
          {register.isPending ? 'Đang tạo…' : 'Tạo tài khoản'}
        </Button>
      </form>
      <p>
        Đã có tài khoản? <Link to={loginLink}>Đăng nhập</Link>
      </p>
    </div>
  );
}
