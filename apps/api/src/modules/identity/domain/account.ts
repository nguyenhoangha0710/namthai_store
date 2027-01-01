const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 15;
const MAX_PASSWORD_LENGTH = 128;

// name@domain.tld without whitespace, control characters or unpaired surrogates.
const EMAIL = /^[^\s@\p{Cc}\p{Cs}]+@[^\s@.\p{Cc}\p{Cs}]+(?:\.[^\s@.\p{Cc}\p{Cs}]+)+$/u;

export type Role = 'CUSTOMER' | 'ADMIN';

export type Account = {
  readonly accountId: number;
  readonly email: string;
  readonly role: Role;
};

export type NewAccount = {
  readonly email: string;
  readonly emailKey: string;
  readonly passwordHash: string;
  readonly role: Role;
};

export type RegistrationField = 'email' | 'password';

export class InvalidRegistrationError extends Error {
  constructor(readonly field: RegistrationField) {
    super(`Invalid registration field: ${field}`);
  }
}

// Registration, sign-in and admin provisioning must share this key (IDN-Q1).
export function toEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return codePoints(trimmed) <= MAX_EMAIL_LENGTH && EMAIL.test(trimmed);
}

// Email is checked first so a request with two bad fields always reports the same one.
export function assertValidRegistration(email: string, password: string): void {
  if (!isValidEmail(email)) throw new InvalidRegistrationError('email');
  const length = codePoints(password);
  if (length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) {
    throw new InvalidRegistrationError('password');
  }
}

export function createAccount(email: string, passwordHash: string, role: Role): NewAccount {
  return { email: email.trim(), emailKey: toEmailKey(email), passwordHash, role };
}

// String.length counts an emoji as two, IDN-Q2 counts it as one.
function codePoints(value: string): number {
  return [...value].length;
}
