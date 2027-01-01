import {
  type ProductChanges,
  productDescription,
  type ProductDetails,
  type ProductImage,
  productImages,
  productName,
  productSports,
} from '../../../modules/catalog/domain/product';
import { SALE_STATUSES } from '../../../modules/catalog/domain/sale-status';
import { InvalidFieldError } from '../../../modules/catalog/domain/text';
import {
  ifSent,
  readBody,
  readChanges,
  readChoice,
  readId,
  readList,
  readNullableText,
  readText,
} from './request-fields';

const FIELDS = ['name', 'description', 'categoryId', 'sportIds', 'images', 'status'];

export function parseNewProduct(body: unknown): ProductDetails {
  const fields = readBody(body, FIELDS);
  const product = {
    name: name(fields.name),
    description: description(fields.description ?? null),
    categoryId: categoryId(fields.categoryId),
    sportIds: sportIds(fields.sportIds === undefined ? [] : fields.sportIds),
    images: images(fields.images === undefined ? [] : fields.images),
  };
  // A new product has no SKU yet, so no image can belong to one.
  if (product.images.some(({ skuId }) => skuId !== null)) throw new InvalidFieldError('images');
  ifSent(fields, 'status', (value) => readChoice(value, ['DRAFT'], 'status'));
  return product;
}

export function parseProductChanges(body: unknown): ProductChanges {
  const fields = readChanges(body, FIELDS);
  return {
    ...ifSent(fields, 'name', name),
    ...ifSent(fields, 'description', description),
    ...ifSent(fields, 'categoryId', categoryId),
    ...ifSent(fields, 'sportIds', sportIds),
    ...ifSent(fields, 'images', images),
    ...ifSent(fields, 'status', (value) => readChoice(value, SALE_STATUSES, 'status')),
  };
}

const name = (value: unknown) => productName(readText(value, 'name'));
const description = (value: unknown) => productDescription(readNullableText(value, 'description'));
const categoryId = (value: unknown) => readId(value, 'categoryId');
const sportIds = (value: unknown) =>
  productSports(readList(value, 'sportIds').map((id) => readId(id, 'sportIds')));
const images = (value: unknown) => productImages(readList(value, 'images').map(image));

// The contract requires both fields, so skuId has to be null for a shared image.
function image(value: unknown): ProductImage {
  if (typeof value !== 'object' || value === null) throw new InvalidFieldError('images');
  const { imageRef, skuId } = readBody(value, ['imageRef', 'skuId']);
  return {
    imageRef: readText(imageRef, 'images'),
    skuId: skuId === null ? null : readId(skuId, 'images'),
  };
}
