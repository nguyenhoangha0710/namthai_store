import { type FormEvent, useState } from 'react';
import type { AdminProduct, AdminSku } from '../../shared/api/schema';
import { formatNumber, parseVnd } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { Dialog } from '../../shared/ui/dialog.tsx';
import { SelectField, TextField } from '../../shared/ui/field.tsx';
import { Notice } from '../../shared/ui/notice.tsx';
import { explain, fieldError, refusedField } from './explain.ts';
import { type SaleStatus, useDeleteSku, useSaveSku } from './queries.ts';
import { isVariantFixed, nextSkuStatuses, SALE_LABEL } from './rules.ts';

type SkuDialogProps = {
  readonly product: AdminProduct;
  /** Missing when the dialog adds a new SKU. */
  readonly sku?: AdminSku;
  readonly onDone: (message: string) => void;
  readonly onClose: () => void;
};

export function SkuDialog({ product, sku, onDone, onClose }: SkuDialogProps) {
  const save = useSaveSku(product.productId, sku?.skuId);
  const remove = useDeleteSku();
  const [price, setPrice] = useState(sku ? formatNumber(sku.priceVnd) : '');
  const [priceMissing, setPriceMissing] = useState(false);
  const busy = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;
  const fixed = isVariantFixed(sku?.status, product.status);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name)).trim();
    const priceVnd = parseVnd(price);
    setPriceMissing(!priceVnd);
    if (!priceVnd) return;
    remove.reset();
    const code = text('code').toUpperCase();
    save.mutate(
      {
        code,
        color: text('color') || null,
        size: text('size') || null,
        priceVnd,
        status: text('status') as SaleStatus,
      },
      { onSuccess: () => onDone(sku ? `Đã lưu SKU ${code}` : `Đã thêm SKU ${code}`) },
    );
  };

  const removeSku = () => {
    if (!sku) return;
    save.reset();
    remove.mutate(sku.skuId, { onSuccess: () => onDone(`Đã xóa SKU ${sku.code}`) });
  };

  return (
    <Dialog title={sku ? `Sửa SKU ${sku.code}` : 'Thêm SKU'} busy={busy} onClose={onClose}>
      <form onSubmit={submit}>
        {error && !refusedField(error) && (
          <Notice title="Chưa lưu được" tone="bad">
            {explain(error)}
          </Notice>
        )}
        <TextField
          label="Mã SKU"
          name="code"
          defaultValue={sku?.code}
          maxLength={50}
          required
          hint="Chữ, số, dấu chấm, gạch ngang hoặc gạch dưới. Mã đã dùng thì không dùng lại được."
          error={fieldError(error, 'code')}
        />
        <div className="two">
          <TextField
            label="Màu"
            name="color"
            defaultValue={sku?.color ?? ''}
            maxLength={50}
            placeholder="Không có"
            readOnly={fixed}
            error={fieldError(error, 'color')}
          />
          <TextField
            label="Size"
            name="size"
            defaultValue={sku?.size ?? ''}
            maxLength={50}
            placeholder="Không có"
            readOnly={fixed}
            error={fieldError(error, 'size')}
          />
          <TextField
            label="Giá (₫)"
            inputMode="numeric"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            onBlur={() => setPrice(formatPrice(price))}
            error={priceMissing ? 'Nhập giá từ 1 đồng.' : fieldError(error, 'priceVnd')}
          />
          <SelectField label="Trạng thái" name="status" defaultValue={sku?.status ?? 'DRAFT'}>
            {nextSkuStatuses(sku?.status, product.status).map((status) => (
              <option key={status} value={status}>
                {SALE_LABEL[status]}
              </option>
            ))}
          </SelectField>
        </div>
        {fixed && (
          <p className="field-hint">
            Khách đã có thể chọn loại này nên không đổi màu, size. Gõ sai thì ngừng bán SKU này và
            thêm SKU mới.
          </p>
        )}
        <Button type="submit" wide disabled={busy}>
          {save.isPending ? 'Đang lưu…' : 'Lưu SKU'}
        </Button>
        {sku?.status === 'DRAFT' && (
          <Button look="danger" wide disabled={busy} onClick={removeSku}>
            Xóa SKU nháp
          </Button>
        )}
        <Button look="line" wide disabled={busy} onClick={onClose}>
          Quay lại
        </Button>
      </form>
    </Dialog>
  );
}

function formatPrice(text: string): string {
  const value = parseVnd(text);
  return value === undefined ? '' : formatNumber(value);
}
