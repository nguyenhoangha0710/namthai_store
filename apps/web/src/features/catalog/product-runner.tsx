import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import type { Product } from '../../shared/api/schema';
import { formatVnd } from '../../shared/format.ts';
import { ProductImage } from '../../shared/ui/product-image.tsx';
import { useMedia } from '../../shared/ui/use-media.ts';
import { lowestPrice } from './product-view.ts';

const PIXELS_PER_SECOND = 45;
const LONGEST_STEP_MS = 50;
const REST_AFTER_TOUCH_MS = 2000;

/**
 * A row of products that moves by itself. It is a normal scrolling row, so a finger can move it too.
 * It rests under the mouse, a finger or the keyboard, and never moves where motion is unwanted.
 */
export function ProductRunner({ products }: { readonly products: readonly Product[] }) {
  const row = useRef<HTMLDivElement>(null);
  const calm = useMedia('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    const element = row.current;
    if (!element || calm) return;
    return keepRunning(element);
  }, [calm, products]);

  return (
    <div className="runner" ref={row}>
      <ProductRow products={products} />
      {!calm && <ProductRow products={products} copy />}
    </div>
  );
}

/** Moves the row until the returned function is called. The second half repeats the first. */
function keepRunning(row: HTMLElement): () => void {
  const listening = new AbortController();
  const { signal } = listening;
  let touching = false;
  let restUntil = 0;
  let position = row.scrollLeft;
  let before = performance.now();
  let frame = 0;

  const listen = (type: string, touches: boolean) =>
    row.addEventListener(
      type,
      () => {
        touching = touches;
        restUntil = performance.now() + REST_AFTER_TOUCH_MS;
      },
      { signal, passive: true },
    );
  listen('touchstart', true);
  listen('touchend', false);
  listen('touchcancel', false);

  const step = (now: number) => {
    const passed = Math.min(now - before, LONGEST_STEP_MS);
    before = now;
    frame = requestAnimationFrame(step);
    if (touching || now < restUntil || row.matches(':hover, :focus-within')) {
      position = row.scrollLeft;
      return;
    }
    const half = row.scrollWidth / 2;
    position = (position + (PIXELS_PER_SECOND * passed) / 1000) % half;
    row.scrollLeft = position;
  };
  frame = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(frame);
    listening.abort();
  };
}

type ProductRowProps = {
  readonly products: readonly Product[];
  /** The repeat that closes the loop. Screen readers and the keyboard skip it. */
  readonly copy?: boolean;
};

function ProductRow({ products, copy = false }: ProductRowProps) {
  return (
    <ul aria-hidden={copy || undefined}>
      {products.map(({ productId, name, images, skus }) => (
        <li key={productId}>
          <Link to={`/san-pham/${productId}`} tabIndex={copy ? -1 : undefined}>
            <ProductImage src={images[0]?.imageRef} />
            <span>{name}</span>
            <strong>{formatVnd(lowestPrice(skus) ?? 0)}</strong>
          </Link>
        </li>
      ))}
    </ul>
  );
}
