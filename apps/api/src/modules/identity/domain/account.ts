const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 15;
const MAX_PASSWORD_LENGTH = 128;

// name@domain.tld without whitespace, control characters or unpaired surrogates.
const EMAIL = /^[^\s@\p{Cc}\p{Cs}]+@[^\s@.\p{Cc}\p{Cs}]+(?:\.[^\s@.\p{Cc}\p{Cs}]+)+$/u;

export type NewCustomer = {
  readonly email: string;
  readonly emailKey: string;
  readonly passwordHash: string;
  readonly role: 'CUSTOMER';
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

// Email is checked first so a request with two bad fields always reports the same one.
export function assertValidRegistration(email: string, password: string): void {
  const trimmed = email.trim();
  if (codePoints(trimmed) > MAX_EMAIL_LENGTH || !EMAIL.test(trimmed)) {
    throw new InvalidRegistrationError('email');
  }
  const length = codePoints(password);
  if (length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) {
    throw new InvalidRegistrationError('password');
  }
}

export function createCustomer(email: string, passwordHash: string): NewCustomer {
  return { email: email.trim(), emailKey: toEmailKey(email), passwordHash, role: 'CUSTOMER' };
}

// String.length counts an emoji as two, IDN-Q2 counts it as one.
function codePoints(value: string): number {
  return [...value].length;
}
