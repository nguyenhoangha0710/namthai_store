import { ApiError, isUnknownOutcome } from '../../shared/api/errors.ts';

const BY_CODE: Readonly<Record<string, string>> = {
  PRODUCT_REQUIRES_ACTIVE_SKU: 'Sản phẩm cần ít nhất một SKU đang bán.',
  INVALID_CATALOG_STATE: 'Trạng thái vừa thay đổi ở nơi khác. Xem lại rồi thử lại.',
  SKU_CODE_TAKEN: 'Mã này đã dùng. Chọn mã khác.',
  VARIANT_EXISTS: 'Sản phẩm đã có SKU cùng màu và size này.',
  NOT_UNUSED_DRAFT: 'Chỉ xóa được bản nháp chưa từng mở bán.',
};

const BY_FIELD: Readonly<Record<string, string>> = {
  name: 'Nhập tên sản phẩm, tối đa 200 ký tự.',
  description: 'Mô tả tối đa 5.000 ký tự.',
  categoryId: 'Chọn danh mục.',
  sportIds: 'Chọn lại môn.',
  images: 'Đường dẫn ảnh bắt đầu bằng /images/ hoặc https:// và không có khoảng trắng.',
  code: 'Mã gồm chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới. Tối đa 50 ký tự.',
  color: 'Màu tối đa 50 ký tự.',
  size: 'Size tối đa 50 ký tự.',
  priceVnd: 'Giá từ 1 đến 1.000.000.000 đồng.',
  delta: 'Số lượng từ 1 đến 1.000.000. Tồn mỗi SKU cũng tối đa 1.000.000.',
  reason: 'Nhập lý do, tối đa 500 ký tự.',
};

/** Which field the server refused, without list positions: images[2].imageRef gives images. */
export function refusedField(error: unknown): string | undefined {
  return error instanceof ApiError ? error.field?.split(/[.[]/)[0] : undefined;
}

/** The message for one field of a form, when the server refused that field. */
export const fieldError = (error: unknown, field: string): string | undefined =>
  refusedField(error) === field ? BY_FIELD[field] : undefined;

/** Everything a form cannot show next to a field. */
export function explain(error: unknown): string {
  if (isUnknownOutcome(error)) {
    return 'Hệ thống chưa trả lời nên chưa rõ đã lưu hay chưa. Xem lại dữ liệu trước khi làm lại.';
  }
  const field = refusedField(error);
  if (field) return BY_FIELD[field] ?? 'Có ô nhập chưa đúng. Kiểm tra rồi thử lại.';
  const code = error instanceof ApiError ? error.code : '';
  return BY_CODE[code] ?? 'Chưa làm được. Tải lại trang rồi thử lại.';
}
