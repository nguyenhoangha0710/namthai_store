import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ProductCard } from '../features/catalog/product-card.tsx';
import { ProductFilters } from '../features/catalog/product-filters.tsx';
import { type ProductFilter, useProducts, useTaxonomy } from '../features/catalog/queries.ts';
import { toQuery } from '../shared/api/http.ts';
import { formatVnd } from '../shared/format.ts';
import { Button } from '../shared/ui/button.tsx';
import { Icon } from '../shared/ui/icon.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { Pagination, readId, readPage } from '../shared/ui/pagination.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

const PAGE_SIZE = 12;

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersTitle = useRef<HTMLHeadingElement>(null);
  const filter = readFilter(params);
  const { page, q, categoryId, sportId, maxPrice } = filter;
  const taxonomy = useTaxonomy();
  const products = useProducts({ ...filter, limit: PAGE_SIZE });

  const categories = taxonomy.data?.categories ?? [];
  const nameOf = new Map(categories.map((category) => [category.categoryId, category.name]));
  const title = (categoryId && nameOf.get(categoryId)) || 'Tất cả sản phẩm';
  usePageTitle(title);

  useEffect(() => {
    if (filtersOpen) filtersTitle.current?.focus();
  }, [filtersOpen]);

  // Any change of filter starts again at page 1, because the old page may not exist (ADR-008).
  const apply = (change: ProductFilter) => {
    const next = toQuery({ q, categoryId, sportId, maxPrice, ...change });
    setParams(next, { preventScrollReset: true });
    setFiltersOpen(false);
  };
  const clear = () => apply({ q: undefined, sportId: undefined, maxPrice: undefined });

  const sport = taxonomy.data?.sports.find((item) => item.sportId === sportId);
  const chips = [
    q && { label: `“${q}”`, without: { q: undefined } },
    sport && { label: sport.name, without: { sportId: undefined } },
    maxPrice !== undefined && {
      label: `Đến ${formatVnd(maxPrice)}`,
      without: { maxPrice: undefined },
    },
  ].filter((chip) => !!chip);
  const clearButton = chips.length > 0 && (
    <button type="button" className="link" onClick={clear}>
      Bỏ lọc
    </button>
  );

  const filtersFor = (instant: boolean) =>
    taxonomy.data && (
      <ProductFilters
        key={`${instant}${maxPrice}${instant ? '' : filtersOpen}`}
        taxonomy={taxonomy.data}
        value={{ categoryId, sportId, maxPrice }}
        instant={instant}
        onApply={apply}
        onClear={instant ? undefined : clear}
      />
    );

  return (
    <div className="container products">
      <div className={filtersOpen ? 'products-page narrow-hidden' : 'products-page'}>
        <p className="breadcrumb">
          <Link to="/">Trang chủ</Link> / {title}
        </p>
        <div className="page-heading">
          <h1>{title}</h1>
          {products.data && <p className="muted">{products.data.total} sản phẩm</p>}
        </div>
        <div className="products-body">
          <aside className="wide-only">{filtersFor(true)}</aside>
          <div>
            <div className="chips">
              <span className="narrow-only">
                <Button look="line" onClick={() => setFiltersOpen(true)}>
                  <Icon name="filter" /> Bộ lọc
                </Button>
              </span>
              {chips.map(({ label, without }) => (
                <button
                  key={label}
                  type="button"
                  className="chip chip-on"
                  aria-label={`Bỏ ${label}`}
                  onClick={() => apply(without)}
                >
                  {label} <Icon name="close" />
                </button>
              ))}
              {clearButton}
            </div>
            {products.isPending && <Loading />}
            {products.isError && (
              <LoadError error={products.error} onRetry={() => void products.refetch()} />
            )}
            {products.data?.total === 0 && (
              <Message
                title="Không có sản phẩm phù hợp"
                text={
                  chips.length > 0
                    ? 'Thử bỏ bớt bộ lọc hoặc tìm tên khác.'
                    : 'Nhóm này chưa có sản phẩm đang bán.'
                }
              >
                {chips.length > 0 && (
                  <Button look="line" onClick={clear}>
                    Bỏ lọc
                  </Button>
                )}
              </Message>
            )}
            <div className="grid" aria-busy={products.isPlaceholderData}>
              {products.data?.items.map((product) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  categoryName={nameOf.get(product.categoryId)}
                />
              ))}
            </div>
            {products.data && (
              <Pagination page={page} limit={PAGE_SIZE} total={products.data.total} />
            )}
          </div>
        </div>
      </div>
      {filtersOpen && (
        <div className="narrow-only">
          <h1 ref={filtersTitle} tabIndex={-1}>
            Bộ lọc
          </h1>
          {filtersFor(false)}
        </div>
      )}
    </div>
  );
}

function readFilter(params: URLSearchParams) {
  return {
    q: params.get('q')?.trim() || undefined,
    categoryId: readId(params, 'categoryId'),
    sportId: readId(params, 'sportId'),
    maxPrice: readId(params, 'maxPrice'),
    page: readPage(params),
  };
}
