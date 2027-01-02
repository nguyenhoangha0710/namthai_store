import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { explain, refusedField } from '../../features/admin/explain.ts';
import { ProductForm } from '../../features/admin/product-form.tsx';
import {
  type SaleStatus,
  useAdminProduct,
  useDeleteProduct,
  useUpdateProduct,
} from '../../features/admin/queries.ts';
import { totalAvailable } from '../../features/admin/rules.ts';
import { SkuDialog } from '../../features/admin/sku-dialog.tsx';
import { SaleTag } from '../../features/admin/tag.tsx';
import { useTaxonomy } from '../../features/catalog/queries.ts';
import { ApiError, hasCode } from '../../shared/api/errors.ts';
import type { AdminProduct, AdminSku, ProductPatch } from '../../shared/api/schema';
import { formatNumber, formatVnd } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Dialog } from '../../shared/ui/dialog.tsx';
import { Loading, LoadError } from '../../shared/ui/message.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';
import { AdminMissing, readPathId } from './missing.tsx';

const LIST = '/quan-tri/san-pham';

export function AdminProductPage() {
  const productId = readPathId(useParams()['productId']);
  return productId === undefined ? <NoProduct /> : <LoadedProduct key={productId} id={productId} />;
}

const NoProduct = () => (
  <AdminMissing title="Không tìm thấy sản phẩm này" to={LIST} label="Sản phẩm" />
);

function LoadedProduct({ id }: { readonly id: number }) {
  const { data, error, refetch } = useAdminProduct(id);
  if (data) return <ProductEditor product={data} />;
  if (error instanceof ApiError && error.status === 404) return <NoProduct />;
  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  return <Loading />;
}

type Open =
  { readonly type: 'sku'; readonly sku?: AdminSku } | { readonly type: 'stop' | 'delete' };
type Done = { readonly title: string; readonly text?: string };

function ProductEditor({ product }: { readonly product: AdminProduct }) {
  const { productId, name, status, skus } = product;
  usePageTitle(name);
  const navigate = useNavigate();
  const taxonomy = useTaxonomy();
  const update = useUpdateProduct(productId);
  const remove = useDeleteProduct(productId);
  const [open, setOpen] = useState<Open>();
  const [done, setDone] = useState<Done>();
  const close = () => setOpen(undefined);

  const save = (patch: ProductPatch, message: Done) => {
    setDone(undefined);
    remove.reset();
    update.mutate(patch, { onSuccess: () => setDone(message), onSettled: close });
  };
  const changeStatus = (next: SaleStatus) => save({ status: next }, statusMessage(product, next));
  const deleteDraft = () => {
    setDone(undefined);
    update.reset();
    remove.mutate(undefined, {
      onSuccess: () => void navigate(LIST, { state: { deletedName: name } }),
      onError: close,
    });
  };
  const openDialog = (dialog: Open) => {
    update.reset();
    remove.reset();
    setDone(undefined);
    setOpen(dialog);
  };
  const error = update.error ?? remove.error;
  const notOpened = hasCode(error, 'PRODUCT_REQUIRES_ACTIVE_SKU');

  return (
    <>
      <p className="breadcrumb">
        <Link to={LIST}>Sản phẩm</Link> / {name}
      </p>
      <div className="page-heading">
        <h1>
          {name} <SaleTag status={status} />
        </h1>
        <div className="actions">
          {status === 'ACTIVE' ? (
            <Button look="danger" onClick={() => openDialog({ type: 'stop' })}>
              Ngừng bán
            </Button>
          ) : (
            <Button disabled={update.isPending} onClick={() => changeStatus('ACTIVE')}>
              {status === 'DRAFT' ? 'Mở bán' : 'Mở bán lại'}
            </Button>
          )}
          {status === 'DRAFT' && (
            <Button look="danger" onClick={() => openDialog({ type: 'delete' })}>
              Xóa bản nháp
            </Button>
          )}
        </div>
      </div>
      {done && (
        <Notice title={done.title} tone="good">
          {done.text}
        </Notice>
      )}
      {error && !refusedField(error) && (
        <Notice title={notOpened ? 'Chưa mở bán được' : 'Chưa lưu được'} tone="bad">
          {explain(error)}
        </Notice>
      )}
      <div className="section-heading">
        <h2>Màu, size và giá (SKU)</h2>
        <Button look="line" onClick={() => openDialog({ type: 'sku' })}>
          Thêm SKU
        </Button>
      </div>
      <SkuTable skus={skus} onEdit={(sku) => openDialog({ type: 'sku', sku })} />
      <h2>Thông tin sản phẩm</h2>
      {taxonomy.data && (
        <ProductForm
          key={skus.map((sku) => sku.skuId).join()}
          taxonomy={taxonomy.data}
          product={product}
          submitLabel="Lưu thay đổi"
          busy={update.isPending}
          error={update.error}
          onSubmit={(fields) => save(fields, { title: 'Đã lưu thay đổi' })}
        />
      )}
      {open?.type === 'sku' && (
        <SkuDialog
          product={product}
          sku={open.sku}
          onClose={close}
          onDone={(title) => {
            setDone({ title });
            close();
          }}
        />
      )}
      {open?.type === 'stop' && (
        <Dialog title="Ngừng bán sản phẩm này?" busy={update.isPending} onClose={close}>
          <p>
            Khách không còn thấy {name}. Phiếu đang chờ vẫn giữ hàng như cũ. Bạn mở bán lại được bất
            cứ lúc nào.
          </p>
          <Button
            look="danger"
            wide
            disabled={update.isPending}
            onClick={() => changeStatus('STOPPED')}
          >
            Ngừng bán
          </Button>
          <Button look="line" wide disabled={update.isPending} onClick={close}>
            Quay lại
          </Button>
        </Dialog>
      )}
      {open?.type === 'delete' && (
        <Dialog title="Xóa bản nháp này?" busy={remove.isPending} onClose={close}>
          <p>Sản phẩm và các SKU của nó bị xóa hẳn. Mã SKU đã dùng thì không dùng lại được.</p>
          <Button look="danger" wide disabled={remove.isPending} onClick={deleteDraft}>
            Xóa bản nháp
          </Button>
          <Button look="line" wide disabled={remove.isPending} onClick={close}>
            Quay lại
          </Button>
        </Dialog>
      )}
    </>
  );
}

function statusMessage({ name, skus }: AdminProduct, next: SaleStatus): Done {
  if (next === 'STOPPED') {
    return { title: 'Đã ngừng bán', text: 'Khách không còn thấy sản phẩm này.' };
  }
  const empty = totalAvailable(skus) === 0;
  return {
    title: `Đã mở bán ${name}`,
    text: empty
      ? 'Khách đã thấy sản phẩm. Kho đang là 0, nhập hàng ở trang Tồn kho để khách mua được.'
      : 'Khách đã thấy sản phẩm.',
  };
}

type SkuTableProps = {
  readonly skus: readonly AdminSku[];
  readonly onEdit: (sku: AdminSku) => void;
};

function SkuTable({ skus, onEdit }: SkuTableProps) {
  if (skus.length === 0) {
    return (
      <p className="muted">
        Chưa có SKU nào. Thêm ít nhất một SKU đang bán thì mới mở bán được sản phẩm.
      </p>
    );
  }
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Mã</th>
          <th>Màu</th>
          <th>Size</th>
          <th>Giá</th>
          <th>Trạng thái</th>
          <th>Có thể bán</th>
          <th>
            <span className="hidden">Thao tác</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {skus.map((sku) => (
          <tr key={sku.skuId}>
            <td>{sku.code}</td>
            <td data-label="Màu">{sku.color ?? 'Không có'}</td>
            <td data-label="Size">{sku.size ?? 'Không có'}</td>
            <td data-label="Giá">{formatVnd(sku.priceVnd)}</td>
            <td data-label="Trạng thái">
              <SaleTag status={sku.status} />
            </td>
            <td data-label="Có thể bán">{formatNumber(sku.available)}</td>
            <td className="cell-action">
              <button type="button" className="link row-link" onClick={() => onEdit(sku)}>
                Sửa<span className="hidden"> {sku.code}</span>
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
