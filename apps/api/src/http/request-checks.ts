import { UnsupportedMediaTypeException } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { badRequest, csrfRejected } from './api-error';

type Next = (error?: unknown) => void;

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function parseWebOrigin(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (!URL.canParse(value) || new URL(value).origin !== value) {
    throw new Error('NT_WEB_ORIGIN must be an origin such as https://nt-store.example');
  }
  return value;
}

// Runs before the body is read. Without a configured origin every write is refused.
export function writeGuard(webOrigin: string | undefined) {
  return (request: IncomingMessage, _response: ServerResponse, next: Next): void => {
    if (READ_METHODS.has(request.method ?? '')) return next();
    const { origin, 'x-nt-request': marker } = request.headers;
    const trusted = webOrigin !== undefined && origin === webOrigin && marker === '1';
    next(trusted ? undefined : csrfRejected());
  };
}

export function noStore(_request: IncomingMessage, response: ServerResponse, next: Next): void {
  response.setHeader('Cache-Control', 'no-store');
  next();
}

// For the operations the contract marks with x-forbid-body.
export function forbidBody(request: IncomingMessage, _response: ServerResponse, next: Next): void {
  next(hasBody(request) ? badRequest() : undefined);
}

export function requireJsonBody(
  request: IncomingMessage,
  _response: ServerResponse,
  next: Next,
): void {
  const mediaType = request.headers['content-type']?.split(';')[0]?.trim().toLowerCase();
  const supported = !hasBody(request) || mediaType === 'application/json';
  next(supported ? undefined : new UnsupportedMediaTypeException());
}

function hasBody(request: IncomingMessage): boolean {
  const { 'content-length': length, 'transfer-encoding': encoding } = request.headers;
  return encoding !== undefined || Number(length ?? 0) > 0;
}
