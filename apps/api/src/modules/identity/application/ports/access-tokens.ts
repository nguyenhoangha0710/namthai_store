export type AccessClaims = { readonly accountId: number; readonly sid: string };

/** Every method throws ServiceUnavailableError when no signing key is configured. */
export interface AccessTokens {
  assertAvailable(): void;

  sign(claims: AccessClaims, issuedAt: Date, expiresAt: Date): Promise<string>;

  /** Returns null for any token that is not valid at the given time. */
  verify(token: string, now: Date): Promise<AccessClaims | null>;
}
