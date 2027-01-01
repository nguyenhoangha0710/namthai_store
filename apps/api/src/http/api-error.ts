import { HttpException } from '@nestjs/common';

type ApiErrorBody = {
  readonly code: string;
  readonly field?: string;
  readonly skuIds?: readonly number[];
  readonly status?: string;
  readonly changes?: readonly object[];
  readonly newTotalVnd?: number;
};

// Carries an error body exactly as the OpenAPI contract defines it.
export class ApiError extends HttpException {
  constructor(
    status: number,
    body: ApiErrorBody,
    readonly headers: Readonly<Record<string, string>> = {},
  ) {
    super(body, status);
  }
}

export const badRequest = () => new ApiError(400, { code: 'BAD_REQUEST' });
export const notFound = () => new ApiError(404, { code: 'NOT_FOUND' });
export const conflict = (code: string) => new ApiError(409, { code });
export const skuConflict = (code: string, skuIds: readonly number[]) =>
  new ApiError(409, { code, skuIds });
export const invalidInput = (field: string) => new ApiError(422, { code: 'INVALID_INPUT', field });
export const adminRequired = () => new ApiError(403, { code: 'ADMIN_REQUIRED' });
export const customerRequired = () => new ApiError(403, { code: 'CUSTOMER_REQUIRED' });
export const csrfRejected = () => new ApiError(403, { code: 'CSRF_REJECTED' });
// Bearer for the access JWT, Session for sign-in and the refresh cookie.
export const unauthenticated = (scheme: 'Bearer' | 'Session') =>
  new ApiError(
    401,
    { code: 'UNAUTHENTICATED' },
    { 'WWW-Authenticate': `${scheme} realm="nt-store"`, 'Cache-Control': 'no-store' },
  );
export const rateLimited = () => new ApiError(429, { code: 'RATE_LIMITED' });
export const unavailable = () => new ApiError(503, { code: 'TEMPORARILY_UNAVAILABLE' });
