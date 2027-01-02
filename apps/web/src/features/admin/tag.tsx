import { STATUS_LABEL } from '../tickets/labels.ts';
import type { TicketStatus } from './queries.ts';
import { SALE_LABEL, type SaleStatus } from './rules.ts';

export const SaleTag = ({ status }: { readonly status: SaleStatus }) => (
  <span className={`tag tag-${status.toLowerCase()}`}>{SALE_LABEL[status]}</span>
);

export const TicketTag = ({ status }: { readonly status: TicketStatus }) => (
  <span className={`tag tag-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
);
