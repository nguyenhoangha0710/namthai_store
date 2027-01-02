import type { AdminSku, Image } from '../../shared/api/schema';
import { SelectField, TextField } from '../../shared/ui/field.tsx';
import { ProductImage } from '../../shared/ui/product-image.tsx';
import { colorsOf } from '../catalog/product-view.ts';

/** `key` only helps React follow a row while it moves. It is never sent. */
export type ImageDraft = Image & { readonly key: string };

const MAX_IMAGES = 20;

type ImageFieldsProps = {
  readonly images: readonly ImageDraft[];
  readonly skus: readonly AdminSku[];
  readonly error: string | undefined;
  readonly onChange: (images: readonly ImageDraft[]) => void;
};

/** The first picture is the one on the product card. */
export function ImageFields({ images, skus, error, onChange }: ImageFieldsProps) {
  const colors = colorsOf(skus);
  const colorOf = (skuId: number | null) => skus.find((sku) => sku.skuId === skuId)?.color ?? '';
  const skuOfColor = (color: string) => skus.find((sku) => sku.color === color)?.skuId ?? null;

  const change = (key: string, values: Partial<Image>) =>
    onChange(images.map((image) => (image.key === key ? { ...image, ...values } : image)));
  const move = (index: number, step: -1 | 1) => {
    const next = [...images];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(index + step, 0, moved);
    onChange(next);
  };
  const add = () => onChange([...images, { key: crypto.randomUUID(), imageRef: '', skuId: null }]);

  return (
    <div className="image-fields">
      {images.map(({ key, imageRef, skuId }, index) => (
        <div key={key} className="image-field">
          <ProductImage src={imageRef.trim()} />
          <div>
            <TextField
              label={`Đường dẫn ảnh ${index + 1}`}
              value={imageRef}
              maxLength={500}
              placeholder="/images/ten-anh.jpg"
              onChange={(event) => change(key, { imageRef: event.target.value })}
            />
            {colors.length > 0 && (
              <SelectField
                label={`Ảnh ${index + 1} dùng cho màu`}
                value={colorOf(skuId)}
                onChange={(event) => change(key, { skuId: skuOfColor(event.target.value) })}
              >
                <option value="">Mọi màu</option>
                {colors.map((color) => (
                  <option key={color}>{color}</option>
                ))}
              </SelectField>
            )}
            <div className="image-buttons">
              <button
                type="button"
                className="link"
                disabled={index === 0}
                aria-label={`Đưa ảnh ${index + 1} lên`}
                onClick={() => move(index, -1)}
              >
                Lên
              </button>
              <button
                type="button"
                className="link"
                disabled={index === images.length - 1}
                aria-label={`Đưa ảnh ${index + 1} xuống`}
                onClick={() => move(index, 1)}
              >
                Xuống
              </button>
              <button
                type="button"
                className="link"
                aria-label={`Xóa ảnh ${index + 1}`}
                onClick={() => onChange(images.filter((image) => image.key !== key))}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      ))}
      {error && <p className="field-error">{error}</p>}
      {images.length < MAX_IMAGES && (
        <button type="button" className="link" onClick={add}>
          Thêm ảnh
        </button>
      )}
    </div>
  );
}
