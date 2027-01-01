import { ProductEditor } from '../../dist/modules/catalog/application/product-editor.js';

export const sku = (skuId, status = 'ACTIVE', fields = {}) => ({
  skuId,
  code: `G${skuId}`,
  color: 'Trắng',
  size: String(skuId),
  priceVnd: 500_000,
  status,
  ...fields,
});

export const product = (fields = {}) => ({
  productId: 1,
  name: 'Giày đá bóng',
  description: null,
  categoryId: 2,
  sportIds: [1],
  images: [],
  status: 'ACTIVE',
  skus: [sku(41)],
  ...fields,
});

// Holds one product and records what the editor asked storage to write.
export function editorOf(stored, { usedCodes = [] } = {}) {
  const calls = [];
  const record =
    (name, result) =>
    async (...args) => (calls.push([name, ...args]), result);
  const editor = new ProductEditor({
    lock: async (id) => (id === stored?.productId ? stored : null),
    productIdOfSku: async () => stored?.productId ?? null,
    isCodeUsed: async (code) => usedCodes.includes(code),
    insertProduct: record('insertProduct', 1),
    updateProduct: record('updateProduct'),
    deleteProduct: record('deleteProduct'),
    insertSku: record('insertSku', 99),
    updateSku: record('updateSku'),
    deleteSku: record('deleteSku'),
  });
  return { editor, calls };
}
