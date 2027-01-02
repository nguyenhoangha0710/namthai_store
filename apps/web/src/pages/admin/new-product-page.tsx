import { Link, useNavigate } from 'react-router';
import { explain, refusedField } from '../../features/admin/explain.ts';
import { ProductForm } from '../../features/admin/product-form.tsx';
import { useCreateProduct } from '../../features/admin/queries.ts';
import { useTaxonomy } from '../../features/catalog/queries.ts';
import { Loading, LoadError } from '../../shared/ui/message.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { usePageTitle } from '../../shared/ui/page-title.ts';

const LIST = '/quan-tri/san-pham';

export function NewProductPage() {
  usePageTitle('Thêm sản phẩm');
  const navigate = useNavigate();
  const taxonomy = useTaxonomy();
  const create = useCreateProduct();

  return (
    <>
      <p className="breadcrumb">
        <Link to={LIST}>Sản phẩm</Link> / Thêm sản phẩm
      </p>
      <h1>Thêm sản phẩm</h1>
      <p className="muted">
        Sản phẩm mới là bản nháp, khách chưa thấy. Lưu xong bạn thêm màu, size và giá.
      </p>
      {create.error && !refusedField(create.error) && (
        <Notice title="Chưa lưu được" tone="bad">
          {explain(create.error)}
        </Notice>
      )}
      {taxonomy.isPending && <Loading />}
      {taxonomy.error && (
        <LoadError error={taxonomy.error} onRetry={() => void taxonomy.refetch()} />
      )}
      {taxonomy.data && (
        <ProductForm
          taxonomy={taxonomy.data}
          submitLabel="Lưu bản nháp"
          busy={create.isPending}
          error={create.error}
          onSubmit={(fields) =>
            create.mutate(fields, {
              onSuccess: ({ productId }) => void navigate(`${LIST}/${productId}`),
            })
          }
          onCancel={() => void navigate(LIST)}
        />
      )}
    </>
  );
}
