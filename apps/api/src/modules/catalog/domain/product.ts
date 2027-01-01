import { InvalidFieldError, paragraph, singleLine } from '../../../shared/text';
import type { SaleStatus } from './sale-status';

const MAX_NAME_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 5_000;
const MAX_IMAGES = 20;
const MAX_IMAGE_REF_LENGTH = 500;
const WEB_IMAGE = /^\/images\/[^\s\\]+$/;
const REMOTE_IMAGE = /^https:\/\/[^\s\\]+$/;

export type ProductImage = { readonly imageRef: string; readonly skuId: number | null };

export type Sku = {
  readonly skuId: number;
  readonly code: string;
  readonly color: string | null;
  readonly size: string | null;
  readonly priceVnd: number;
  readonly status: SaleStatus;
};

/** SKUs are ordered by id and images as the admin arranged them. */
export type Product = {
  readonly productId: number;
  readonly name: string;
  readonly description: string | null;
  readonly categoryId: number;
  readonly sportIds: readonly number[];
  readonly images: readonly ProductImage[];
  readonly status: SaleStatus;
  readonly skus: readonly Sku[];
};

export type ProductDetails = Omit<Product, 'productId' | 'status' | 'skus'>;

// Only the fields that are present change.
export type ProductChanges = Partial<ProductDetails & { readonly status: SaleStatus }>;

export function productName(value: string): string {
  return singleLine(value, MAX_NAME_LENGTH, 'name');
}

export function productDescription(value: string | null): string | null {
  return value === null ? null : paragraph(value, MAX_DESCRIPTION_LENGTH, 'description');
}

export function productSports(sportIds: readonly number[]): readonly number[] {
  if (new Set(sportIds).size !== sportIds.length) throw new InvalidFieldError('sportIds');
  return sportIds;
}

// Plain http and schemes such as javascript: must never reach the page (CAT-Q2).
export function productImages(images: readonly ProductImage[]): readonly ProductImage[] {
  const valid = images.length <= MAX_IMAGES && images.every(({ imageRef }) => isImageRef(imageRef));
  if (!valid) throw new InvalidFieldError('images');
  return images;
}

function isImageRef(ref: string): boolean {
  if (ref.length > MAX_IMAGE_REF_LENGTH || /[\p{Cc}\p{Cs}]/u.test(ref)) return false;
  return WEB_IMAGE.test(ref) || (REMOTE_IMAGE.test(ref) && URL.canParse(ref));
}

// What customers may see: null unless the product and at least one of its SKUs are on sale.
export function publicProduct(product: Product): Product | null {
  const skus = product.skus.filter(({ status }) => status === 'ACTIVE');
  if (product.status !== 'ACTIVE' || skus.length === 0) return null;
  const visible = new Set(skus.map(({ skuId }) => skuId));
  const images = product.images.filter(({ skuId }) => skuId === null || visible.has(skuId));
  return { ...product, skus, images };
}
