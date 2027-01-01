export type NewRefreshToken = { readonly value: string; readonly hash: Uint8Array };

export interface RefreshTokens {
  create(): NewRefreshToken;

  /** Returns null when the value cannot be a refresh token. */
  hash(value: string): Uint8Array | null;
}
