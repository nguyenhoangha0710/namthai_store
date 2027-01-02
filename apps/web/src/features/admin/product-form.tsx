import { type FormEvent, useState } from 'react';
import type { AdminProduct, AdminSku, NewProduct, Taxonomy } from '../../shared/api/schema';
import { Button } from '../../shared/ui/button.tsx';
import { SelectField, TextArea, TextField } from '../../shared/ui/field.tsx';
import { childrenOf } from '../catalog/product-view.ts';
import { fieldError } from './explain.ts';
import { type ImageDraft, ImageFields, toDraft } from './image-fields.tsx';
import { usePictureUpload } from './use-picture-upload.ts';

/** What the form can edit. Sale status and SKUs have their own buttons. */
export type ProductFields = Required<Omit<NewProduct, 'status'>>;

type ProductFormProps = {
  readonly taxonomy: Taxonomy;
  readonly product?: AdminProduct;
  readonly submitLabel: string;
  readonly busy: boolean;
  readonly error: unknown;
  readonly onSubmit: (fields: ProductFields) => void;
  readonly onCancel?: () => void;
};

const NO_SKUS: readonly AdminSku[] = [];

export function ProductForm(props: ProductFormProps) {
  const { taxonomy, product, submitLabel, busy, error, onSubmit, onCancel } = props;
  const [images, setImages] = useState<readonly ImageDraft[]>(
    () => product?.images.map(({ imageRef, skuId }) => toDraft(imageRef, skuId)) ?? [],
  );
  const upload = usePictureUpload((imageRef) => setImages((now) => [...now, toDraft(imageRef)]));
  const [nameMissing, setNameMissing] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    setNameMissing(name === '');
    if (name === '') return;
    onSubmit({
      name,
      description: String(data.get('description')).trim() || null,
      categoryId: Number(data.get('categoryId')),
      sportIds: data.getAll('sportIds').map(Number),
      images: images
        .map(({ imageRef, skuId }) => ({ imageRef: imageRef.trim(), skuId }))
        .filter(({ imageRef }) => imageRef !== ''),
    });
  };

  return (
    <form className="product-form" onSubmit={submit} noValidate>
      <div>
        <TextField
          label="Tên sản phẩm"
          name="name"
          defaultValue={product?.name}
          maxLength={200}
          placeholder="Ví dụ: Giày trắng kẻ xanh"
          error={nameMissing ? 'Nhập tên sản phẩm.' : fieldError(error, 'name')}
        />
        <SelectField
          label="Danh mục"
          name="categoryId"
          defaultValue={product?.categoryId}
          error={fieldError(error, 'categoryId')}
        >
          {childrenOf(taxonomy.categories, null).map((group) => (
            <optgroup key={group.categoryId} label={group.name}>
              <option value={group.categoryId}>{group.name}</option>
              {childrenOf(taxonomy.categories, group.categoryId).map((child) => (
                <option key={child.categoryId} value={child.categoryId}>
                  {child.name}
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>
        <fieldset className="checks">
          <legend>Môn</legend>
          {taxonomy.sports.map(({ sportId, name }) => (
            <label key={sportId}>
              <input
                type="checkbox"
                name="sportIds"
                value={sportId}
                defaultChecked={product?.sportIds.includes(sportId)}
              />
              {name}
            </label>
          ))}
          <p className="field-hint">Phụ kiện dùng cho mọi môn thì để trống.</p>
        </fieldset>
      </div>
      <div>
        <TextArea
          label="Mô tả"
          name="description"
          rows={4}
          defaultValue={product?.description ?? ''}
          maxLength={5000}
          placeholder="Chất liệu, dáng, dùng cho sân nào"
          error={fieldError(error, 'description')}
        />
        <ImageFields
          images={images}
          skus={product?.skus ?? NO_SKUS}
          upload={upload}
          error={fieldError(error, 'images')}
          onChange={setImages}
        />
      </div>
      <div className="actions">
        <Button type="submit" disabled={busy || !!upload.progress}>
          {busy ? 'Đang lưu…' : submitLabel}
        </Button>
        {onCancel && (
          <Button look="line" onClick={onCancel}>
            Quay lại
          </Button>
        )}
      </div>
    </form>
  );
}
