import { type FormEvent, useState } from 'react';
import { Link, useParams } from 'react-router';
import { explain, fieldError, refusedField } from '../../features/admin/explain.ts';
import { useAdminTicket, useConfirmTicket, useRejectTicket } from '../../features/admin/queries.ts';
import { listUnits } from '../../features/admin/rules.ts';
import { TicketTag } from '../../features/admin/tag.tsx';
import { SOURCE_LABEL } from '../../features/tickets/labels.ts';
import { ApiError, isUnknownOutcome } from '../../shared/api/errors.ts';
import type { AdminTicket } from '../../shared/api/schema';
import { formatMoment, formatVariant, formatVnd } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Dialog } from '../../shared/ui/dialog.tsx';
import { TextField } from '../../shared/ui/field.tsx';
import { Loading, LoadError } from '../../shared/ui/message.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';
import { AdminMissing, readPathId } from './missing.tsx';

export function AdminTicketPage() {
  const ticketId = readPathId(useParams()['ticketId']);
  return ticketId === undefined ? <NoTicket /> : <LoadedTicket key={ticketId} id={ticketId} />;
}

const NoTicket = () => (
  <AdminMissing title="Không tìm thấy phiếu này" to="/quan-tri/phieu" label="Phiếu đặt mua" />
);

function LoadedTicket({ id }: { readonly id: number }) {
  const { data, error, refetch } = useAdminTicket(id);
  if (data) return <TicketDetail ticket={data} />;
  if (error instanceof ApiError && error.status === 404) return <NoTicket />;
  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  return <Loading />;
}

function TicketDetail({ ticket }: { readonly ticket: AdminTicket }) {
  const { ticketId, items, status } = ticket;
  const title = `Phiếu ${ticketId}`;
  usePageTitle(title);
  const [asking, setAsking] = useState<'confirm' | 'reject'>();
  const confirm = useConfirmTicket(ticketId);
  const reject = useRejectTicket(ticketId);
  const busy = confirm.isPending || reject.isPending;
  const close = () => setAsking(undefined);

  const submitConfirm = () => confirm.mutate(undefined, { onSettled: close });
  const submitReject = (reason: string) =>
    reject.mutate(reason, {
      onSettled: (_data, error) => {
        if (!refusedField(error)) close();
      },
    });
  const open = (dialog: 'confirm' | 'reject') => {
    confirm.reset();
    reject.reset();
    setAsking(dialog);
  };
  const failure = confirm.error ?? (refusedField(reject.error) ? null : reject.error);
  const units = listUnits(items);

  return (
    <>
      <p className="breadcrumb">
        <Link to="/quan-tri/phieu">Phiếu đặt mua</Link> / {title}
      </p>
      <h1>{title}</h1>
      {confirm.isSuccess && (
        <Notice title={`Đã xác nhận phiếu ${ticketId}`} tone="good">
          Kho đã trừ {units}.
        </Notice>
      )}
      {reject.isSuccess && (
        <Notice title={`Đã từ chối phiếu ${ticketId}`} tone="good">
          {units} đã được bán lại.
        </Notice>
      )}
      {failure && <Failure error={failure} status={status} />}
      <div className="ticket">
        <section>
          <h2>Hàng đã đặt</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Mã</th>
                <th>Đơn giá</th>
                <th>Số lượng</th>
                <th>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.skuId}>
                  <td>
                    <strong>{item.name}</strong>
                    <span className="muted block">
                      {formatVariant(item) || 'Không có màu, size'}
                    </span>
                  </td>
                  <td data-label="Mã">{item.code}</td>
                  <td data-label="Đơn giá">{formatVnd(item.unitPriceVnd)}</td>
                  <td data-label="Số lượng">{item.quantity}</td>
                  <td data-label="Thành tiền">{formatVnd(item.unitPriceVnd * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Giá lúc đặt, không đổi theo giá bán hiện tại.</p>
        </section>
        <aside className="box">
          <p className="pair">
            <span>Trạng thái</span>
            <TicketTag status={status} />
          </p>
          <p className="pair">
            <span>Khách</span>
            <span className="break">{ticket.customerEmail}</span>
          </p>
          <p className="pair">
            <span>Đặt lúc</span>
            <span>{formatMoment(ticket.createdAt)}</span>
          </p>
          <p className="pair">
            <span>Cách mua</span>
            <span>{SOURCE_LABEL[ticket.purchaseSource]}</span>
          </p>
          {ticket.closedAt && (
            <p className="pair">
              <span>Xử lý lúc</span>
              <span>{formatMoment(ticket.closedAt)}</span>
            </p>
          )}
          <p className="total">
            <span>Tổng tiền</span>
            <strong>{formatVnd(ticket.totalVnd)}</strong>
          </p>
          {ticket.rejectionReason && (
            <p>
              <span className="muted block">Lý do từ chối</span>
              {ticket.rejectionReason}
            </p>
          )}
          {status === 'PENDING' && (
            <>
              <Button wide onClick={() => open('confirm')}>
                Xác nhận đã nhận hàng
              </Button>
              <Button look="danger" wide onClick={() => open('reject')}>
                Từ chối phiếu
              </Button>
            </>
          )}
        </aside>
      </div>
      {asking === 'confirm' && (
        <Dialog title="Khách đã nhận hàng?" busy={busy} onClose={close}>
          <p>
            Kho sẽ trừ {units}, và phiếu được tính vào doanh số. Xác nhận rồi thì không đổi lại
            được.
          </p>
          <Button wide disabled={busy} onClick={submitConfirm}>
            {busy ? 'Đang xác nhận…' : 'Xác nhận đã nhận hàng'}
          </Button>
          <Button look="line" wide disabled={busy} onClick={close}>
            Quay lại
          </Button>
        </Dialog>
      )}
      {asking === 'reject' && (
        <RejectDialog
          ticketId={ticketId}
          busy={busy}
          error={fieldError(reject.error, 'reason')}
          onSubmit={submitReject}
          onClose={close}
        />
      )}
    </>
  );
}

type FailureProps = { readonly error: unknown; readonly status: AdminTicket['status'] };

function Failure({ error, status }: FailureProps) {
  if (isUnknownOutcome(error)) {
    return (
      <Notice title="Chưa rõ kết quả" tone="bad">
        Hệ thống chưa trả lời. Xem trạng thái bên dưới rồi thử lại nếu phiếu vẫn chờ.
      </Notice>
    );
  }
  if (error instanceof ApiError && error.code === 'TICKET_ALREADY_CANCELLED') {
    return (
      <Notice title="Khách vừa hủy phiếu này" tone="bad">
        Phiếu không xử lý được nữa. Hàng đang giữ đã được bán lại.
      </Notice>
    );
  }
  return (
    <Notice title="Chưa xử lý được phiếu" tone="bad">
      {status === 'PENDING' ? explain(error) : 'Phiếu đã được xử lý ở nơi khác.'}
    </Notice>
  );
}

type RejectDialogProps = {
  readonly ticketId: number;
  readonly busy: boolean;
  readonly error: string | undefined;
  readonly onSubmit: (reason: string) => void;
  readonly onClose: () => void;
};

function RejectDialog({ ticketId, busy, error, onSubmit, onClose }: RejectDialogProps) {
  const [missing, setMissing] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get('reason')).trim();
    setMissing(reason === '');
    if (reason !== '') onSubmit(reason);
  };
  return (
    <Dialog title={`Từ chối phiếu ${ticketId}`} busy={busy} onClose={onClose}>
      <p>Hàng đang giữ sẽ bán lại được ngay. Từ chối rồi thì không đổi lại được.</p>
      <form onSubmit={submit} noValidate>
        <TextField
          label="Lý do"
          name="reason"
          maxLength={500}
          hint="Bắt buộc, tối đa 500 ký tự. Khách đọc được lý do này."
          error={missing ? 'Nhập lý do để khách biết.' : error}
        />
        <Button type="submit" look="danger" wide disabled={busy}>
          {busy ? 'Đang từ chối…' : 'Từ chối phiếu'}
        </Button>
        <Button look="line" wide disabled={busy} onClick={onClose}>
          Quay lại
        </Button>
      </form>
    </Dialog>
  );
}
