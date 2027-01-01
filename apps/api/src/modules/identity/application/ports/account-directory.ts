export interface AccountDirectory {
  /** The address as the person typed it. Null when there is no such account. */
  findEmail(accountId: number): Promise<string | null>;
}
