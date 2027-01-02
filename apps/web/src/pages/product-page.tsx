import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { loginPath } from '../features/auth/next-page.ts';
import { useAccount } from '../features/auth/session-context.tsx';
import { useAddToCart } from '../features/cart/queries.ts';
import { type Choice, findSku, firstChoice, imagesFor } from '../features/catalog/product-view.ts';
import { useProduct, useTaxonomy } from '../features/catalog/queries.ts';
import { VariantPicker } from '../features/catalog/variant-picker.tsx';
import { useCheckout } from '../features/checkout/checkout-provider.tsx';
import { ApiError, hasCode, isUnknownOutcome } from '../shared/api/errors.ts';
import type { ItemConflict, Product } from '../shared/api/schema';
import { ButtonLink } from '../shared/ui/button.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';
import { ProductImage } from '../shared/ui/product-image.tsx';

export function ProductPage() {
  const productId = Number(useParams()['productId']);
  const valid = Number.isSafeInteger(productId) && productId > 0;
  const { data, error, isPending, refetch } = useProduct(valid ? productId : undefined);
  if (!valid || (error instanceof ApiError && error.status === 404)) return <ProductGone />;
  if (isPending) return <Loading />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return <ProductDetail key={productId} product={data} />;
}

function ProductGone() {
  usePageTitle('Không còn sản phẩm này');
  return (
    <Message page title="Không còn sản phẩm này" text="Sản phẩm đã ngừng bán hoặc link bị sai.">
      <ButtonLink to="/san-pham">Xem sản phẩm khác</ButtonLink>
    </Message>
  );
}

type Outcome = { readonly title: string; readonly text?: string; readonly good?: boolean };

function ProductDetail({ product }: { readonly product: Product }) {
  usePageTitle(product.name);
  const [choice, setChoice] = useState<Choice>(() => firstChoice(product.skus));
  const [quantity, setQuantity] = useState(1);
  const [outcome, setOutcome] = useState<Outcome>();
  const account = useAccount();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const addToCart = useAddToCart();
  const openCheckout = useCheckout();
  const { data: taxonomy } = useTaxonomy();
  const sku = findSku(product.skus, choice);
  const category = taxonomy?.categories.find((item) => item.categoryId === product.categoryId);

  const choose = (next: Choice) => {
    setChoice(next);
    setQuantity(1);
    setOutcome(undefined);
  };

  /** Guests come back here after signing in and choose again. Nothing is added for them (IDN-Q4). */
  const asCustomer = (action: () => void) => () => {
    setOutcome(undefined);
    if (account) action();
    else void navigate(loginPath(pathname));
  };

  const add = asCustomer(() => {
    if (!sku) return;
    addToCart.mutate(
      { skuId: sku.skuId, quantityToAdd: quantity },
      {
        onSuccess: () => setOutcome({ title: 'Đã thêm vào giỏ', good: true }),
        onError: (error) => setOutcome(explainAdd(error)),
      },
    );
  });

  const buy = asCustomer(() => {
    if (!sku) return;
    const { skuId, code, color, size, priceVnd } = sku;
    const item = { skuId, code, color, size, name: product.name, quantity };
    openCheckout({
      source: 'BUY_NOW',
      items: [{ ...item, expectedPrice: priceVnd }],
      changes: [],
      onRefused: (conflict) => setOutcome(explainRefusal(conflict)),
    });
  });

  return (
    <>
      {outcome && (
        <div className={outcome.good ? 'strip strip-good' : 'strip'}>
          <Notice title={outcome.title} tone={outcome.good ? 'good' : 'bad'}>
            {outcome.text ?? <Link to="/gio-hang">Xem giỏ hàng</Link>}
          </Notice>
        </div>
      )}
      <div className="container detail">
        <Gallery key={choice.color} name={product.name} images={imagesFor(product, choice.color)} />
        <div className="detail-info">
          {category && <p className="muted">{category.name}</p>}
          <h1>{product.name}</h1>
          <VariantPicker
            skus={product.skus}
            choice={choice}
            quantity={quantity}
            readOnly={account?.role === 'ADMIN'}
            busy={addToCart.isPending}
            onChoose={choose}
            onQuantity={setQuantity}
            onBuy={buy}
            onAdd={add}
          />
        </div>
        {product.description && (
          <section className="detail-description">
            <h2>Mô tả</h2>
            <p>{product.description}</p>
          </section>
        )}
      </div>
    </>
  );
}

type GalleryProps = { readonly name: string; readonly images: readonly string[] };

function Gallery({ name, images }: GalleryProps) {
  const [picked, setPicked] = useState(0);
  const shown = images[picked] ?? images[0];
  return (
    <div className="gallery">
      <ProductImage src={shown} alt={name} eager />
      {images.length > 1 && (
        <div className="gallery-row">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Ảnh ${index + 1}`}
              aria-pressed={image === shown}
              onClick={() => setPicked(index)}
            >
              <ProductImage src={image} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function explainAdd(error: unknown): Outcome {
  // The command adds up, so sending it again could add twice. The customer checks first.
  if (isUnknownOutcome(error)) {
    return {
      title: 'Chưa rõ đã thêm hay chưa',
      text: 'Shop chưa trả lời. Mở giỏ hàng kiểm tra trước khi bấm thêm lại.',
    };
  }
  if (hasCode(error, 'INSUFFICIENT_STOCK') || hasCode(error, 'SKU_UNAVAILABLE')) {
    return explainRefusal(error.body as ItemConflict, 'Chưa thêm được');
  }
  return { title: 'Chưa thêm được', text: 'Kiểm tra số lượng rồi thử lại.' };
}

function explainRefusal({ code }: ItemConflict, title = 'Chưa đặt được'): Outcome {
  return code === 'SKU_UNAVAILABLE'
    ? { title, text: 'Shop vừa ngừng bán loại này.' }
    : { title, text: 'Shop không còn đủ số lượng này, tính cả phần đang có trong giỏ của bạn.' };
}
