import { Link, useSearchParams } from 'react-router';
import { STATUS_LABEL } from '../features/tickets/labels.ts';
import { useMyTickets } from '../features/tickets/queries.ts';
import { formatMoment, formatVnd } from '../shared/format.ts';
import { ButtonLink } from '../shared/ui/button.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { Pagination, readPage } from '../shared/ui/pagination.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

export function MyTicketsPage() {
  usePageTitle('Phiếu của tôi');
  const [params] = useSearchParams();
  const { data, error, isPending, refetch } = useMyTickets(readPage(params));
  if (isPending) return <Loading />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (data.total === 0) {
    return (
      <Message page title="Bạn chưa có phiếu nào" text="Đặt mua xong, phiếu sẽ nằm ở đây.">
        <ButtonLink to="/san-pham">Xem sản phẩm</ButtonLink>
      </Message>
    );
  }
  return (
    <div className="container">
      <h1>Phiếu của tôi</h1>
      <table className="table table-plain">
        <thead>
          <tr>
            <th>Mã phiếu</th>
            <th>Đặt lúc</th>
            <th>Trạng thái</th>
            <th>Tổng tiền</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map(({ ticketId, createdAt, status, totalVnd }) => (
            <tr key={ticketId}>
              <td>
                <Link className="row-link" to={`/phieu-cua-toi/${ticketId}`}>
                  Phiếu {ticketId}
                </Link>
              </td>
              <td data-label="Đặt lúc">{formatMoment(createdAt)}</td>
              <td data-label="Trạng thái">{STATUS_LABEL[status]}</td>
              <td data-label="Tổng tiền">{formatVnd(totalVnd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination {...data} />
    </div>
  );
}
