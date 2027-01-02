import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { loginPath } from '../features/auth/next-page.ts';
import { useAccount } from '../features/auth/session-context.tsx';
import { useAddToCart } from '../features/cart/queries.ts';
import { type Choice, findSku, firstChoice, imagesFor } from '../features/catalog/product-view.ts';
import { useProduct, useTaxonomy } from '../features/catalog/queries.ts';
import { Price, VariantPicker } from '../features/catalog/variant-picker.tsx';
import { BuyBar, type Purpose, VariantSheet } from '../features/catalog/variant-sheet.tsx';
import { useCheckout } from '../features/checkout/checkout-provider.tsx';
import { ApiError, hasCode, isUnknownOutcome } from '../shared/api/errors.ts';
import type { ItemConflict, Product } from '../shared/api/schema';
import { ORDERING_OPEN } from '../shared/shop.ts';
import { ButtonLink } from '../shared/ui/button.tsx';
import { Icon } from '../shared/ui/icon.tsx';
import { Loading, LoadError, Message } from '../shared/ui/message.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { OrderNotice } from '../shared/ui/order-notice.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';
import { ProductImage } from '../shared/ui/product-image.tsx';
import { useMedia } from '../shared/ui/use-media.ts';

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
  const [sheet, setSheet] = useState<Purpose>();
  const narrow = useMedia('(max-width: 860px)');
  const account = useAccount();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const addToCart = useAddToCart();
  const openCheckout = useCheckout();
  const { data: taxonomy } = useTaxonomy();
  const sku = findSku(product.skus, choice);
  const readOnly = account?.role === 'ADMIN';
  const usesSheet = narrow && !readOnly;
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
        onSettled: () => setSheet(undefined),
      },
    );
  });

  const buy = asCustomer(() => {
    if (!sku) return;
    const { skuId, code, color, size, priceVnd } = sku;
    setSheet(undefined);
    const item = { skuId, code, color, size, name: product.name, quantity };
    openCheckout({
      source: 'BUY_NOW',
      items: [{ ...item, expectedPrice: priceVnd }],
      changes: [],
      onRefused: (conflict) => setOutcome(explainRefusal(conflict)),
    });
  });

  const fields = { product, choice, quantity, onChoose: choose, onQuantity: setQuantity };

  return (
    <>
      {outcome && <Toast outcome={outcome} onClose={() => setOutcome(undefined)} />}
      <div className="container detail">
        <Gallery
          key={usesSheet ? 'all' : choice.color}
          name={product.name}
          label={product.skus.some(({ color }) => color !== null) ? 'Màu' : 'Ảnh'}
          images={imagesFor(product, usesSheet ? undefined : choice.color)}
        />
        <div className="detail-info">
          {category && <p className="muted">{category.name}</p>}
          <h1>{product.name}</h1>
          {usesSheet ? (
            <>
              <Price skus={product.skus} choice={{}} />
              {!ORDERING_OPEN && <OrderNotice />}
            </>
          ) : (
            <VariantPicker
              {...fields}
              readOnly={readOnly}
              busy={addToCart.isPending}
              onBuy={buy}
              onAdd={add}
            />
          )}
        </div>
        {product.description && (
          <section className="detail-description">
            <h2>Mô tả</h2>
            <p>{product.description}</p>
          </section>
        )}
      </div>
      {usesSheet && (
        <BuyBar skus={product.skus} onOpen={(purpose) => asCustomer(() => setSheet(purpose))()} />
      )}
      {usesSheet && sheet && (
        <VariantSheet
          {...fields}
          purpose={sheet}
          busy={addToCart.isPending}
          onClose={() => setSheet(undefined)}
          onConfirm={sheet === 'buy' ? buy : add}
        />
      )}
    </>
  );
}

const TOAST_MS = 5000;

type ToastProps = { readonly outcome: Outcome; readonly onClose: () => void };

/** Good news leaves by itself. Bad news stays until the customer closes it or tries again. */
function Toast({ outcome, onClose }: ToastProps) {
  const { title, text, good } = outcome;
  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (!good) return;
    const timer = setTimeout(() => close(), TOAST_MS);
    return () => clearTimeout(timer);
  }, [outcome, good]);
  return (
    <div className="toast">
      <Notice title={title} tone={good ? 'good' : 'bad'}>
        {text ?? <Link to="/gio-hang">Xem giỏ hàng</Link>}
      </Notice>
      <button type="button" aria-label="Đóng thông báo" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}

type GalleryProps = {
  readonly name: string;
  /** Says what the small pictures show. */
  readonly label: string;
  readonly images: readonly string[];
};

/** One strip of pictures, moved by a swipe or by the small pictures below it. */
function Gallery({ name, label, images }: GalleryProps) {
  const strip = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const show = (index: number) => {
    const { current } = strip;
    current?.scrollTo({ left: index * current.clientWidth });
  };
  return (
    <div className="gallery">
      <div
        className="gallery-strip"
        ref={strip}
        tabIndex={0}
        role="group"
        aria-label="Ảnh sản phẩm"
        onScroll={({ currentTarget }) =>
          setShown(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth))
        }
      >
        {images.length === 0 && <ProductImage src={null} />}
        {images.map((image, index) => (
          <ProductImage
            key={image}
            src={image}
            alt={index === 0 ? name : `${name}, ảnh ${index + 1}`}
            eager={index === 0}
          />
        ))}
      </div>
      {images.length > 1 && (
        <>
          <p className="gallery-count narrow-only" aria-hidden="true">
            {shown + 1}/{images.length}
          </p>
          <p className="label narrow-only">{label}</p>
          <div className="gallery-row">
            {images.map((image, index) => (
              <button
                key={image}
                type="button"
                aria-label={`Ảnh ${index + 1}`}
                aria-pressed={index === shown}
                onClick={() => show(index)}
              >
                <ProductImage src={image} />
              </button>
            ))}
          </div>
        </>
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
