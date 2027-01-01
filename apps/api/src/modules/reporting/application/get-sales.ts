import type {
  CompletedTickets,
  SalesTotals,
} from '../../orders/application/ports/completed-tickets';
import { periodOf, type ReportDays } from '../domain/report-days';

export type Sales = ReportDays & SalesTotals;

// Always adds up the tickets themselves, so there is no second copy that could differ (ADR-001).
export class GetSales {
  constructor(private readonly tickets: CompletedTickets) {}

  async execute(days: ReportDays): Promise<Sales> {
    return { ...days, ...(await this.tickets.total(periodOf(days))) };
  }
}
