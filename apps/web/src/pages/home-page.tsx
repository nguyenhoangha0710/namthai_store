import { Link } from 'react-router';
import { ProductCard } from '../features/catalog/product-card.tsx';
import { childrenOf } from '../features/catalog/product-view.ts';
import { useProducts, useTaxonomy } from '../features/catalog/queries.ts';
import type { Category } from '../shared/api/schema';
import { SHOP } from '../shared/shop.ts';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';
import { HomeHero } from './home-hero.tsx';

// Three fill the row on a wide screen, four fill two rows on a phone.
const PRODUCTS_PER_GROUP = 4;

export function HomePage() {
  usePageTitle();
  const taxonomy = useTaxonomy();
  const products = useProducts({ limit: 1 });
  const categories = taxonomy.data?.categories ?? [];
  return (
    <>
      <HomeHero />
      {taxonomy.isPending && <Loading />}
      {taxonomy.isError && (
        <div className="group">
          <LoadError error={taxonomy.error} onRetry={() => void taxonomy.refetch()} />
        </div>
      )}
      {products.data?.total === 0 && (
        <div className="group">
          <Message
            title="Chưa có sản phẩm đang bán"
            text="Shop chưa mở bán món nào. Bạn quay lại sau nhé."
          />
        </div>
      )}
      {childrenOf(categories, null).map((group, index) => (
        <ProductGroup key={group.categoryId} group={group} order={index + 1} all={categories} />
      ))}
      <section className="band" id="ve-nt-store">
        <div className="placeholder">Ảnh cửa hàng</div>
        <div>
          <h2>Về NT STORE</h2>
          <p>Giới thiệu shop, hai đến ba câu.</p>
        </div>
      </section>
      <section className="band band-last" id="lien-he">
        <div>
          <h2>Liên hệ</h2>
          <p>{SHOP.address}</p>
          <p className="muted">Giờ mở cửa: shop bổ sung</p>
          <div className="actions">
            <a className="button button-main" href={SHOP.zalo}>
              Nhắn Zalo
            </a>
            <a className="button button-line" href={SHOP.directions}>
              Chỉ đường
            </a>
          </div>
        </div>
        <div className="placeholder">Bản đồ</div>
      </section>
    </>
  );
}

type ProductGroupProps = {
  readonly group: Category;
  readonly order: number;
  readonly all: readonly Category[];
};

function ProductGroup({ group, order, all }: ProductGroupProps) {
  const { categoryId, name } = group;
  const { data, isError, error, refetch } = useProducts({ categoryId, limit: PRODUCTS_PER_GROUP });
  const nameOf = new Map(all.map((category) => [category.categoryId, category.name]));
  if (data?.total === 0) return null;
  return (
    <section className="group">
      <div className="group-heading">
        <span aria-hidden="true">{String(order).padStart(2, '0')}</span>
        <h2>{name}</h2>
        <hr />
        <Link to={`/san-pham?categoryId=${categoryId}`}>
          Xem nhóm này<span className="hidden"> {name}</span>
        </Link>
      </div>
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      <div className="grid">
        {data?.items.map((product) => (
          <ProductCard
            key={product.productId}
            product={product}
            categoryName={nameOf.get(product.categoryId)}
          />
        ))}
      </div>
    </section>
  );
}
