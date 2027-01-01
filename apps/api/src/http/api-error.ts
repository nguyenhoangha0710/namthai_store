import { HttpException } from '@nestjs/common';

type ApiErrorBody = { readonly code: string; readonly field?: string };

// Carries an error body exactly as the OpenAPI contract defines it.
export class ApiError extends HttpException {
  constructor(status: number, body: ApiErrorBody) {
    super(body, status);
  }
}

export const badRequest = () => new ApiError(400, { code: 'BAD_REQUEST' });
export const csrfRejected = () => new ApiError(403, { code: 'CSRF_REJECTED' });
export const rateLimited = () => new ApiError(429, { code: 'RATE_LIMITED' });
export const unavailable = () => new ApiError(503, { code: 'TEMPORARILY_UNAVAILABLE' });
