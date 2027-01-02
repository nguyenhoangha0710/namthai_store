import { useState } from 'react';
import { Link } from 'react-router';
import type { Product } from '../../shared/api/schema';
import { formatVnd } from '../../shared/format.ts';
import { ProductImage } from '../../shared/ui/product-image.tsx';
import { canBuy, colorPictures, lowestPrice } from './product-view.ts';

type ProductCardProps = { readonly product: Product; readonly categoryName?: string };

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const [picked, setPicked] = useState<string>();
  const pictures = colorPictures(product);
  const price = lowestPrice(product.skus);
  const inStock = product.skus.some(canBuy);

  return (
    <article className="card">
      <Link to={`/san-pham/${product.productId}`} className="card-link">
        <span className="card-picture">
          <ProductImage src={picked ?? product.images[0]?.imageRef} />
          <span className="card-more" aria-hidden="true">
            Xem chi tiết
          </span>
        </span>
        <span className="card-text">
          <span className={inStock ? 'card-stock' : 'card-stock card-stock-out'}>
            {inStock ? 'Còn hàng' : 'Hết hàng'}
          </span>
          <strong className="card-name">{product.name}</strong>
          {categoryName && <span className="card-category wide-only">{categoryName}</span>}
          {price !== undefined && <strong className="card-price">Từ {formatVnd(price)}</strong>}
        </span>
      </Link>
      {pictures.length > 0 && (
        <div className="card-colors">
          {pictures.slice(0, 5).map((picture, index) => (
            <button
              key={picture}
              type="button"
              aria-label={`Xem ảnh màu ${index + 1} của ${product.name}`}
              aria-pressed={picture === picked}
              onMouseEnter={() => setPicked(picture)}
              onClick={() => setPicked(picture)}
            >
              <ProductImage src={picture} />
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
