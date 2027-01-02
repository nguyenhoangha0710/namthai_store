import { useState } from 'react';

type ProductImageProps = {
  readonly src: string | null | undefined;
  /** Leave empty when the name is already next to the picture. */
  readonly alt?: string;
  readonly eager?: boolean;
};

/** A square picture that keeps its place when the file is missing. */
export function ProductImage({ src, alt = '', eager = false }: ProductImageProps) {
  const [broken, setBroken] = useState<string>();
  if (!src || broken === src) return <span className="product-image product-image-empty" />;
  return (
    <img
      className="product-image"
      src={src}
      alt={alt}
      width={720}
      height={720}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setBroken(src)}
    />
  );
}
