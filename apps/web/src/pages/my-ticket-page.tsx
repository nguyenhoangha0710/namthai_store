import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { MOCK_ORDER_TEXT, SOURCE_LABEL, STATUS_LABEL } from '../features/tickets/labels.ts';
import { useCancelTicket, useMyTicket } from '../features/tickets/queries.ts';
import { ApiError, isUnknownOutcome } from '../shared/api/errors.ts';
import type { Ticket } from '../shared/api/schema';
import { formatMoment, formatSku, formatVnd } from '../shared/format.ts';
import { Button, ButtonLink } from '../shared/ui/button.tsx';
import { Dialog } from '../shared/ui/dialog.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

export function MyTicketPage() {
  const ticketId = Number(useParams()['ticketId']);
  const valid = Number.isSafeInteger(ticketId) && ticketId > 0;
  const { data, error, isPending, refetch } = useMyTicket(valid ? ticketId : undefined);
  if (!valid || (error instanceof ApiError && error.status === 404)) return <TicketMissing />;
  if (isPending) return <Loading />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return <TicketDetail key={ticketId} ticket={data} />;
}

function TicketMissing() {
  usePageTitle('Không tìm thấy phiếu');
  return (
    <Message page title="Không tìm thấy phiếu này" text="Kiểm tra lại mã phiếu của bạn.">
      <ButtonLink to="/phieu-cua-toi">Phiếu của tôi</ButtonLink>
    </Message>
  );
}

function TicketDetail({ ticket }: { readonly ticket: Ticket }) {
  const title = `Phiếu ${ticket.ticketId}`;
  usePageTitle(title);
  const location = useLocation();
  const justPlaced = (location.state as { justPlaced?: boolean } | null)?.justPlaced === true;
  const [asking, setAsking] = useState(false);
  const cancel = useCancelTicket(ticket.ticketId);
  const confirmCancel = () => cancel.mutate(undefined, { onSettled: () => setAsking(false) });

  return (
    <div className="container">
      <p className="breadcrumb">
        <Link to="/phieu-cua-toi">Phiếu của tôi</Link> / {title}
      </p>
      <h1>{title}</h1>
      <TicketNotice ticket={ticket} justPlaced={justPlaced} justCancelled={cancel.isSuccess} />
      {cancel.error && (
        <Notice title="Chưa hủy được" tone="bad">
          {isUnknownOutcome(cancel.error)
            ? 'Shop chưa trả lời. Xem trạng thái bên dưới rồi thử lại.'
            : 'Shop vừa xử lý phiếu này. Trạng thái bên dưới là mới nhất.'}
        </Notice>
      )}
      <div className="ticket">
        <section>
          <h2>Hàng đã đặt</h2>
          <ul className="lines">
            {ticket.items.map((item) => (
              <li key={item.skuId}>
                <div>
                  <strong>{item.name}</strong>
                  <span className="muted">
                    {formatSku(item)}. {formatVnd(item.unitPriceVnd)} × {item.quantity}
                  </span>
                </div>
                <strong>{formatVnd(item.unitPriceVnd * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <p className="muted">Giá lúc đặt, không đổi theo giá bán hiện tại.</p>
        </section>
        <aside className="box">
          <h2>Trạng thái: {STATUS_LABEL[ticket.status]}</h2>
          <p className="pair">
            <span>Đặt lúc</span>
            <span>{formatMoment(ticket.createdAt)}</span>
          </p>
          <p className="pair">
            <span>Cách mua</span>
            <span>{SOURCE_LABEL[ticket.purchaseSource]}</span>
          </p>
          <p className="total">
            <span>Tổng tiền</span>
            <strong>{formatVnd(ticket.totalVnd)}</strong>
          </p>
          {ticket.status === 'PENDING' && (
            <Button look="line" wide onClick={() => setAsking(true)}>
              Hủy phiếu
            </Button>
          )}
        </aside>
      </div>
      <p className="muted">{MOCK_ORDER_TEXT}</p>
      {asking && (
        <Dialog title="Hủy phiếu này?" busy={cancel.isPending} onClose={() => setAsking(false)}>
          <p>Shop sẽ không giữ hàng cho phiếu này nữa. Hủy rồi thì không đổi lại được.</p>
          <Button look="danger" wide disabled={cancel.isPending} onClick={confirmCancel}>
            {cancel.isPending ? 'Đang hủy…' : 'Hủy phiếu'}
          </Button>
          <Button look="line" wide disabled={cancel.isPending} onClick={() => setAsking(false)}>
            Quay lại
          </Button>
        </Dialog>
      )}
    </div>
  );
}

type TicketNoticeProps = {
  readonly ticket: Ticket;
  readonly justPlaced: boolean;
  readonly justCancelled: boolean;
};

function TicketNotice({ ticket, justPlaced, justCancelled }: TicketNoticeProps) {
  switch (ticket.status) {
    case 'PENDING':
      return justPlaced ? (
        <Notice title="Đặt thành công" tone="good">
          Shop đang giữ hàng cho bạn và sẽ xem phiếu này.
        </Notice>
      ) : null;
    case 'COMPLETED':
      return (
        <Notice title="Đã nhận hàng (mô phỏng)" tone="good">
          Shop đã xác nhận phiếu này{ticket.closedAt && ` lúc ${formatMoment(ticket.closedAt)}`}.
        </Notice>
      );
    case 'REJECTED':
      return <Notice title="Shop đã từ chối phiếu này">Lý do: {ticket.rejectionReason}</Notice>;
    case 'CANCELLED':
      return (
        <Notice title={justCancelled ? 'Đã hủy phiếu' : 'Bạn đã hủy phiếu này'}>
          Shop không còn giữ hàng cho phiếu này.
        </Notice>
      );
  }
}
