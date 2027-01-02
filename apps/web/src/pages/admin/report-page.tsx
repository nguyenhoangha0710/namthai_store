import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useSales } from '../../features/admin/queries.ts';
import { ApiError } from '../../shared/api/errors.ts';
import type { Sales } from '../../shared/api/schema';
import { formatNumber, formatVnd, vietnamDay } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { TextField } from '../../shared/ui/field.tsx';
import { Loading, LoadError } from '../../shared/ui/message.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';

const DEFAULT_DAYS = 7;

export function AdminReportPage() {
  usePageTitle('Báo cáo doanh số');
  const [params, setParams] = useSearchParams();
  const now = new Date();
  const fromDate = params.get('fromDate') ?? vietnamDay(now, 1 - DEFAULT_DAYS);
  const toDate = params.get('toDate') ?? vietnamDay(now);
  const reversed = fromDate > toDate;
  const { data, error, isPending, refetch } = useSales({ fromDate, toDate }, !reversed);
  const badDate = error instanceof ApiError && error.status === 422;

  const view = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = { fromDate: String(form.get('fromDate')), toDate: String(form.get('toDate')) };
    if (next.fromDate === fromDate && next.toDate === toDate) void refetch();
    else setParams(next);
  };

  return (
    <>
      <h1>Báo cáo doanh số</h1>
      <form className="admin-filters" key={`${fromDate}|${toDate}`} onSubmit={view}>
        <TextField label="Từ ngày" name="fromDate" type="date" required defaultValue={fromDate} />
        <TextField
          label="Đến ngày"
          name="toDate"
          type="date"
          required
          defaultValue={toDate}
          error={reversed ? 'Đến ngày phải bằng hoặc sau Từ ngày.' : undefined}
        />
        <Button type="submit">Xem</Button>
      </form>
      {badDate && <p className="field-error">Ngày trên địa chỉ trang không đúng. Chọn lại ngày.</p>}
      {!reversed && isPending && <Loading />}
      {error && !badDate && !data && <LoadError error={error} onRetry={() => void refetch()} />}
      {!reversed && data && <SalesFigures sales={data} />}
      {!reversed && (
        <p className="muted">
          Chỉ tính phiếu đã xác nhận, theo ngày shop xác nhận. Đây là số liệu mô phỏng, không phải
          tiền đã thu.
        </p>
      )}
    </>
  );
}

function SalesFigures({ sales }: { readonly sales: Sales }) {
  return (
    <>
      <dl className="figures">
        <div>
          <dt>Tổng tiền</dt>
          <dd>{formatVnd(sales.totalVnd)}</dd>
        </div>
        <div>
          <dt>Số phiếu hoàn tất</dt>
          <dd>{formatNumber(sales.ticketCount)}</dd>
        </div>
        <div>
          <dt>Số sản phẩm đã bán</dt>
          <dd>{formatNumber(sales.unitCount)}</dd>
        </div>
      </dl>
      {sales.ticketCount === 0 && <p>Chưa có phiếu nào hoàn tất trong kỳ này.</p>}
    </>
  );
}
