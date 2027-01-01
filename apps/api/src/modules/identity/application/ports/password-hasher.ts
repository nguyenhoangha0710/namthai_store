export interface PasswordHasher {
  /** Matches no password and costs as much to verify as a real hash. */
  readonly decoyHash: string;

  hash(password: string): Promise<string>;

  verify(password: string, hash: string): Promise<boolean>;
}
