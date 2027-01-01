import { type Fields, readText } from '../../../http/request-fields';
import { type ReportDays, reportDays } from '../domain/report-days';

export function parseReportDays({ fromDate, toDate }: Fields): ReportDays {
  return reportDays(readText(fromDate, 'fromDate'), readText(toDate, 'toDate'));
}
