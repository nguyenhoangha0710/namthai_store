/** From one moment up to, but not including, another. */
export type Period = { readonly from: Date; readonly before: Date };

export type SalesTotals = {
  readonly ticketCount: number;
  readonly unitCount: number;
  readonly totalVnd: number;
};

/** What Orders tells Reporting. A class, because Reporting finds it by this name in NestJS. */
export abstract class CompletedTickets {
  /**
   * Adds up the tickets that an admin confirmed in the period, at the prices they were bought for.
   * Throws ServiceUnavailableError when storage fails.
   */
  abstract total(period: Period): Promise<SalesTotals>;
}
