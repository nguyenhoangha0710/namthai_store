/** The server answered with an error status. `code` comes from the contract, for example PRICE_CHANGED. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly body: unknown;

  constructor(status: number, body: unknown) {
    const code = readText(body, 'code') ?? '';
    super(`${status} ${code}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.body = body;
  }

  get field(): string | undefined {
    return readText(this.body, 'field');
  }
}

/** Nothing came back, so a write may or may not have happened. */
export class NoResponseError extends Error {
  constructor(cause?: unknown) {
    super('No response', { cause });
    this.name = 'NoResponseError';
  }
}

export function hasCode(error: unknown, code: string): error is ApiError {
  return error instanceof ApiError && error.code === code;
}

/** True when the outcome of a write cannot be known from the answer. */
export function isUnknownOutcome(error: unknown): boolean {
  return error instanceof NoResponseError || (error instanceof ApiError && error.status >= 500);
}

function readText(body: unknown, key: string): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const value = (body as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : undefined;
}
