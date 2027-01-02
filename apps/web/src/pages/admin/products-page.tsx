import type { FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { CategoryFilter } from '../../features/admin/category-filter.tsx';
import { type SaleStatus, useAdminProducts } from '../../features/admin/queries.ts';
import { SALE_LABEL, totalAvailable } from '../../features/admin/rules.ts';
import { readStatus, StatusTabs } from '../../features/admin/status-tabs.tsx';
import { SaleTag } from '../../features/admin/tag.tsx';
import { lowestPrice } from '../../features/catalog/product-view.ts';
import { useTaxonomy } from '../../features/catalog/queries.ts';
import { formatNumber, formatVnd } from '../../shared/format.ts';
import { ButtonLink } from '../../shared/ui/button.tsx';
import { Loading, LoadError, Message } from '../../shared/ui/message.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { Pagination, readId, readPage } from '../../shared/ui/pagination.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';
import { ProductImage } from '../../shared/ui/product-image.tsx';

const STATUSES: readonly SaleStatus[] = ['DRAFT', 'ACTIVE', 'STOPPED'];
const TABS = [
  { value: undefined, label: 'Tất cả' },
  ...STATUSES.map((value) => ({ value, label: SALE_LABEL[value] })),
];

export function AdminProductsPage() {
  usePageTitle('Sản phẩm');
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const deletedName = (location.state as { deletedName?: string } | null)?.deletedName;
  const q = params.get('q')?.trim() || undefined;
  const categoryId = readId(params, 'categoryId');
  const status = readStatus(params, STATUSES);
  const { data: taxonomy } = useTaxonomy();
  const { data, error, isPending, isPlaceholderData, refetch } = useAdminProducts({
    q,
    categoryId,
    status,
    page: readPage(params),
  });
  const categories = taxonomy?.categories ?? [];
  const nameOf = new Map(categories.map((category) => [category.categoryId, category.name]));
  const filtered = q !== undefined || categoryId !== undefined || status !== undefined;

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('q')).trim();
    const next = new URLSearchParams(params);
    next.delete('page');
    if (text) next.set('q', text);
    else next.delete('q');
    setParams(next);
  };

  return (
    <>
      <div className="page-heading">
        <h1>Sản phẩm</h1>
        <ButtonLink to="/quan-tri/san-pham/moi">Thêm sản phẩm</ButtonLink>
      </div>
      {deletedName && <Notice title={`Đã xóa bản nháp ${deletedName}`} tone="good" />}
      <div className="admin-filters">
        <form role="search" onSubmit={search}>
          <input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            maxLength={200}
            placeholder="Tìm theo tên sản phẩm"
            aria-label="Tìm theo tên sản phẩm"
          />
        </form>
        <CategoryFilter categories={categories} categoryId={categoryId} />
        <StatusTabs label="Trạng thái sản phẩm" tabs={TABS} value={status} />
      </div>
      {isPending && <Loading />}
      {!data && error && <LoadError error={error} onRetry={() => void refetch()} />}
      {data?.total === 0 && (
        <Message
          title={filtered ? 'Không có sản phẩm phù hợp' : 'Chưa có sản phẩm nào'}
          text={filtered ? 'Thử chọn danh mục, trạng thái hoặc tên khác.' : undefined}
        >
          {filtered && (
            <ButtonLink look="line" to="/quan-tri/san-pham">
              Bỏ lọc
            </ButtonLink>
          )}
        </Message>
      )}
      {data && data.total > 0 && (
        <div aria-busy={isPlaceholderData}>
          <table className="table table-products">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Danh mục</th>
                <th>Trạng thái</th>
                <th>Số SKU</th>
                <th>Giá từ</th>
                <th>Có thể bán</th>
                <th>
                  <span className="hidden">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((product) => {
                const price = lowestPrice(product.skus);
                return (
                  <tr key={product.productId}>
                    <td>
                      <span className="product-cell">
                        <ProductImage src={product.images[0]?.imageRef} />
                        <strong>{product.name}</strong>
                      </span>
                    </td>
                    <td data-label="Danh mục">{nameOf.get(product.categoryId)}</td>
                    <td data-label="Trạng thái">
                      <SaleTag status={product.status} />
                    </td>
                    <td data-label="Số SKU">{product.skus.length}</td>
                    <td data-label="Giá từ">
                      {price === undefined ? 'Chưa có' : formatVnd(price)}
                    </td>
                    <td data-label="Có thể bán">{formatNumber(totalAvailable(product.skus))}</td>
                    <td className="cell-action">
                      <Link className="row-link" to={`/quan-tri/san-pham/${product.productId}`}>
                        Sửa<span className="hidden"> {product.name}</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted">{data.total} sản phẩm</p>
          <Pagination {...data} />
        </div>
      )}
    </>
  );
}
