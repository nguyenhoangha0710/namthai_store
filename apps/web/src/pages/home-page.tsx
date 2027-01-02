import { Link } from 'react-router';
import { ProductCard } from '../features/catalog/product-card.tsx';
import { ProductRunner } from '../features/catalog/product-runner.tsx';
import { canBuy, childrenOf } from '../features/catalog/product-view.ts';
import { useProducts, useTaxonomy } from '../features/catalog/queries.ts';
import type { Category, Product } from '../shared/api/schema';
import { SHOP } from '../shared/shop.ts';
import { Icon } from '../shared/ui/icon.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';
import { ProductImage } from '../shared/ui/product-image.tsx';
import { useMedia } from '../shared/ui/use-media.ts';
import { HomeHero } from './home-hero.tsx';

// Three fill the row on a wide screen, six fill three rows on a phone.
const PRODUCTS_PER_GROUP = 6;
const PRODUCTS_IN_RUNNER = 24;

export function HomePage() {
  usePageTitle();
  const narrow = useMedia('(max-width: 860px)');
  const taxonomy = useTaxonomy();
  const products = useProducts({ limit: PRODUCTS_IN_RUNNER });
  const categories = taxonomy.data?.categories ?? [];
  const onSale = products.data?.items ?? [];
  const inStock = onSale.filter(({ skus }) => skus.some(canBuy));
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
      {narrow && <CategoryTiles categories={categories} products={onSale} />}
      {narrow && inStock.length > 0 && (
        <section className="group">
          <div className="group-heading">
            <h2>Đang bán tại shop</h2>
            <Link to="/san-pham">
              Xem tất cả <Icon name="next" />
            </Link>
          </div>
          <ProductRunner products={inStock} />
        </section>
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
              <Icon name="chat" /> Nhắn Zalo
            </a>
            <a className="button button-line" href={SHOP.directions}>
              <Icon name="pin" /> Chỉ đường
            </a>
          </div>
        </div>
        <div className="placeholder">Bản đồ</div>
      </section>
    </>
  );
}

type CategoryTilesProps = {
  readonly categories: readonly Category[];
  readonly products: readonly Product[];
};

/** Each category shows the picture of one of its products. Empty categories stay out. */
function CategoryTiles({ categories, products }: CategoryTilesProps) {
  const tiles = categories.flatMap(({ categoryId, name }) => {
    const product = products.find((item) => item.categoryId === categoryId);
    return product ? [{ categoryId, name, picture: product.images[0]?.imageRef }] : [];
  });
  if (tiles.length === 0) return null;
  return (
    <nav className="tiles" aria-label="Nhóm sản phẩm">
      {tiles.map(({ categoryId, name, picture }) => (
        <Link key={categoryId} to={`/san-pham?categoryId=${categoryId}`}>
          <ProductImage src={picture} />
          {name}
        </Link>
      ))}
    </nav>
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
        <span className="wide-only" aria-hidden="true">
          {String(order).padStart(2, '0')}
        </span>
        <h2>{name}</h2>
        <hr className="wide-only" />
        <Link to={`/san-pham?categoryId=${categoryId}`}>
          Xem nhóm này<span className="hidden"> {name}</span> <Icon name="next" />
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
