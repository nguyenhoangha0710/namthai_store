import { type FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useInventory } from '../../features/admin/queries.ts';
import { StockDialog } from '../../features/admin/stock-dialog.tsx';
import type { Balance } from '../../shared/api/schema';
import { formatNumber } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { TextField } from '../../shared/ui/field.tsx';
import { Loading, LoadError, Message } from '../../shared/ui/message.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { Pagination, readPage } from '../../shared/ui/pagination.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';

export function AdminStockPage() {
  usePageTitle('Tồn kho');
  const [params, setParams] = useSearchParams();
  const code = params.get('code')?.trim() || undefined;
  const q = params.get('q')?.trim() || undefined;
  const [editing, setEditing] = useState<Balance>();
  const [done, setDone] = useState<{ readonly title: string; readonly text: string }>();
  const { data, error, isPending, isPlaceholderData, refetch } = useInventory({
    code,
    q,
    page: readPage(params),
  });

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const name of ['code', 'q']) {
      const text = String(form.get(name)).trim();
      if (text) next.set(name, text);
    }
    setParams(next);
  };

  return (
    <>
      <h1>Tồn kho</h1>
      {done && (
        <Notice title={done.title} tone="good">
          {done.text}
        </Notice>
      )}
      <form className="admin-filters" role="search" key={`${code}|${q}`} onSubmit={search}>
        <TextField
          label="Mã SKU"
          name="code"
          defaultValue={code}
          maxLength={50}
          placeholder="Ví dụ: G41"
        />
        <TextField
          label="Tên sản phẩm"
          name="q"
          defaultValue={q}
          maxLength={200}
          placeholder="Ví dụ: giày trắng"
        />
        <Button type="submit" look="line">
          Tìm
        </Button>
      </form>
      {isPending && <Loading />}
      {!data && error && <LoadError error={error} onRetry={() => void refetch()} />}
      {data?.total === 0 && (
        <Message title="Không có SKU phù hợp" text="Thử một đoạn khác của mã hoặc tên." />
      )}
      {data && data.total > 0 && (
        <div aria-busy={isPlaceholderData}>
          <table className="table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Sản phẩm</th>
                <th>Màu</th>
                <th>Size</th>
                <th>Hiện có</th>
                <th>Đang giữ</th>
                <th>Có thể bán</th>
                <th>
                  <span className="hidden">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((balance) => (
                <tr key={balance.skuId}>
                  <td>
                    <strong>{balance.code}</strong>
                  </td>
                  <td data-label="Sản phẩm">{balance.productName}</td>
                  <td data-label="Màu">{balance.color ?? 'Không có'}</td>
                  <td data-label="Size">{balance.size ?? 'Không có'}</td>
                  <td data-label="Hiện có">{formatNumber(balance.onHand)}</td>
                  <td data-label="Đang giữ">{formatNumber(balance.reserved)}</td>
                  <td data-label="Có thể bán">
                    <strong>{formatNumber(balance.available)}</strong>
                  </td>
                  <td className="cell-action">
                    <button
                      type="button"
                      className="link row-link"
                      onClick={() => {
                        setDone(undefined);
                        setEditing(balance);
                      }}
                    >
                      Nhập, xuất<span className="hidden"> {balance.code}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">{data.total} SKU. Có thể bán bằng hiện có trừ đang giữ.</p>
          <Pagination {...data} />
        </div>
      )}
      {editing && (
        <StockDialog
          balance={data?.items.find((item) => item.skuId === editing.skuId) ?? editing}
          onClose={() => setEditing(undefined)}
          onDone={(title, text) => {
            setDone({ title, text });
            setEditing(undefined);
          }}
        />
      )}
    </>
  );
}
