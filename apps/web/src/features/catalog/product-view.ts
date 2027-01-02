import type { Category, Image, Product, SkuView } from '../../shared/api/schema';

export type Choice = { readonly color?: string; readonly size?: string };

type Variant = Pick<SkuView, 'skuId' | 'color' | 'size'>;

const unique = <T>(values: readonly (T | null)[]): T[] => [
  ...new Set(values.filter((value): value is T => value !== null)),
];

export const colorsOf = (skus: readonly Variant[]): string[] => unique(skus.map((s) => s.color));

/** Sizes of the chosen color, or every size while no color is chosen. */
export function sizesOf(skus: readonly Variant[], color?: string): string[] {
  const shown = color === undefined ? skus : skus.filter((sku) => sku.color === color);
  return unique(shown.map((sku) => sku.size));
}

/** The one SKU that matches. Goods without variants match an empty choice. */
export function findSku<T extends Variant>(skus: readonly T[], choice: Choice): T | undefined {
  return skus.find(
    (sku) => sku.color === (choice.color ?? null) && sku.size === (choice.size ?? null),
  );
}

/** A single color needs no click. A size is never chosen for the customer (FR-03). */
export function firstChoice(skus: readonly Variant[]): Choice {
  const colors = colorsOf(skus);
  return colors.length === 1 ? { color: colors[0] } : {};
}

/** Keeps the size only when the new color comes in it (WF-Q2). */
export function changeColor(skus: readonly Variant[], choice: Choice, color: string): Choice {
  const { size } = choice;
  return size !== undefined && sizesOf(skus, color).includes(size) ? { color, size } : { color };
}

/** "màu và size", "size"... or undefined when nothing is missing. */
export function missingPart(skus: readonly Variant[], choice: Choice): string | undefined {
  const needsColor = choice.color === undefined && colorsOf(skus).length > 0;
  const needsSize = choice.size === undefined && sizesOf(skus, choice.color).length > 0;
  const parts = [needsColor && 'màu', needsSize && 'size'].filter(Boolean);
  return parts.length === 0 ? undefined : parts.join(' và ');
}

export const canBuy = (sku: Pick<SkuView, 'available' | 'sellable'>): boolean =>
  sku.sellable && sku.available > 0;

export const isSizeOffered = (skus: readonly SkuView[], size: string, color?: string): boolean =>
  skus.some((sku) => sku.size === size && canBuy(sku) && (!color || sku.color === color));

export const lowestPrice = (skus: readonly { readonly priceVnd: number }[]): number | undefined =>
  skus.length === 0 ? undefined : Math.min(...skus.map((sku) => sku.priceVnd));

type Pictured = { readonly images: readonly Image[]; readonly skus: readonly Variant[] };

/** Pictures of the chosen color first, then the ones shared by the whole product. */
export function imagesFor({ images, skus }: Pictured, color?: string): string[] {
  if (color === undefined) return unique(images.map((image) => image.imageRef));
  const own = new Set(skus.filter((sku) => sku.color === color).map((sku) => sku.skuId));
  const ofColor = images.filter(({ skuId }) => skuId !== null && own.has(skuId));
  const shared = images.filter(({ skuId }) => skuId === null);
  const shown = [...ofColor, ...shared];
  return unique((shown.length > 0 ? shown : images).map((image) => image.imageRef));
}

/** The first picture that belongs to this color alone. */
export function colorPicture({ images, skus }: Pictured, color: string): string | undefined {
  const own = new Set(skus.filter((sku) => sku.color === color).map((sku) => sku.skuId));
  return images.find(({ skuId }) => skuId !== null && own.has(skuId))?.imageRef;
}

/** One picture per color for the row under a card. Empty when there is nothing to compare. */
export function colorPictures(product: Pick<Product, 'images' | 'skus'>): string[] {
  const own = new Set(product.images.map(({ skuId }) => skuId).filter((skuId) => skuId !== null));
  const pictures = colorsOf(product.skus.filter(({ skuId }) => own.has(skuId))).map(
    (color) => imagesFor(product, color)[0] ?? null,
  );
  return pictures.length < 2 ? [] : unique(pictures);
}

export function rootOf(categories: readonly Category[], categoryId: number): Category | undefined {
  let current = categories.find((category) => category.categoryId === categoryId);
  while (current && current.parentId !== null) {
    const { parentId } = current;
    current = categories.find((category) => category.categoryId === parentId);
  }
  return current;
}

export const childrenOf = (
  categories: readonly Category[],
  parentId: number | null,
): readonly Category[] => categories.filter((category) => category.parentId === parentId);
