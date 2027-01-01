import { badRequest } from '../../../http/api-error';

const FIELDS = ['email', 'password'];

export type CredentialsInput = { readonly email: string; readonly password: string };

export function parseCredentialsInput(body: unknown): CredentialsInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw badRequest();
  if (Object.keys(body).some((key) => !FIELDS.includes(key))) throw badRequest();
  const { email, password } = body as Record<string, unknown>;
  return { email: textOrEmpty(email), password: textOrEmpty(password) };
}

// An empty string breaks the rules of both operations, so a missing field gets the same 422.
function textOrEmpty(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
