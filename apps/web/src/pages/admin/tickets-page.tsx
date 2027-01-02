import { Link, useSearchParams } from 'react-router';
import { type TicketStatus, useAdminTickets } from '../../features/admin/queries.ts';
import { readStatus, StatusTabs } from '../../features/admin/status-tabs.tsx';
import { SOURCE_LABEL, STATUS_LABEL } from '../../features/tickets/labels.ts';
import { formatMoment, formatVnd } from '../../shared/format.ts';
import { Loading, LoadError, Message } from '../../shared/ui/message.tsx';
import { Pagination, readPage } from '../../shared/ui/pagination.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';

const STATUSES: readonly TicketStatus[] = ['PENDING', 'COMPLETED', 'REJECTED', 'CANCELLED'];
const TABS = STATUSES.map((value) => ({ value, label: STATUS_LABEL[value] }));

export function AdminTicketsPage() {
  usePageTitle('Phiếu đặt mua');
  const [params] = useSearchParams();
  const status = readStatus(params, STATUSES) ?? 'PENDING';
  const { data, error, isPending, isPlaceholderData, refetch } = useAdminTickets({
    status,
    page: readPage(params),
  });
  const pending = status === 'PENDING';

  return (
    <>
      <h1>Phiếu đặt mua</h1>
      <StatusTabs label="Trạng thái phiếu" tabs={TABS} value={status} />
      {isPending && <Loading />}
      {!data && error && <LoadError error={error} onRetry={() => void refetch()} />}
      {data?.total === 0 && (
        <Message
          title={
            pending
              ? 'Không còn phiếu nào chờ xác nhận'
              : `Không có phiếu nào ${STATUS_LABEL[status].toLowerCase()}`
          }
          text={pending ? 'Khi khách đặt mua, phiếu mới sẽ nằm ở đây.' : undefined}
        />
      )}
      {data && data.total > 0 && (
        <div aria-busy={isPlaceholderData}>
          <table className="table">
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Đặt lúc</th>
                <th>Cách mua</th>
                <th>Tổng tiền</th>
                <th>
                  <span className="hidden">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map(({ ticketId, createdAt, purchaseSource, totalVnd }) => (
                <tr key={ticketId}>
                  <td>Phiếu {ticketId}</td>
                  <td data-label="Đặt lúc">{formatMoment(createdAt)}</td>
                  <td data-label="Cách mua">{SOURCE_LABEL[purchaseSource]}</td>
                  <td data-label="Tổng tiền">{formatVnd(totalVnd)}</td>
                  <td className="cell-action">
                    <Link className="row-link" to={`/quan-tri/phieu/${ticketId}`}>
                      Xem phiếu<span className="hidden"> {ticketId}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            {data.total} phiếu{pending && ', phiếu cũ nhất ở trên'}
          </p>
          <Pagination {...data} />
        </div>
      )}
    </>
  );
}
