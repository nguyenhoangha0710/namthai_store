import { ApiError, hasCode } from '../../shared/api/errors.ts';
import type { Credentials } from '../../shared/api/schema';

export const MIN_PASSWORD = 15;

/** Counts characters the way the server does, so an emoji is one (IDN-Q2). */
export const isPasswordLongEnough = (password: string): boolean =>
  [...password].length >= MIN_PASSWORD;

export function readCredentials(form: HTMLFormElement): Credentials {
  const data = new FormData(form);
  return { email: String(data.get('email')).trim(), password: String(data.get('password')) };
}

type AccountProblem = {
  readonly email?: string;
  readonly password?: string;
  readonly general?: string;
};

export function explainAccountError(error: unknown): AccountProblem {
  if (!error) return {};
  if (hasCode(error, 'EMAIL_IN_USE')) {
    return { email: 'Email này đã có tài khoản. Đăng nhập hoặc dùng email khác.' };
  }
  if (error instanceof ApiError) {
    if (error.status === 401) return { general: 'Email hoặc mật khẩu không đúng.' };
    if (error.status === 429) {
      return { general: 'Bạn đã thử quá nhiều lần. Chờ 15 phút rồi thử lại.' };
    }
    if (error.field === 'email') return { email: 'Nhập email dạng ten@tenmien.vn.' };
    if (error.field === 'password') return { password: 'Mật khẩu cần từ 15 đến 128 ký tự.' };
  }
  return { general: 'Shop chưa trả lời. Kiểm tra mạng rồi thử lại.' };
}
