import type { Ticket } from '../../shared/api/schema';

export const STATUS_LABEL: Record<Ticket['status'], string> = {
  PENDING: 'Chờ xác nhận',
  COMPLETED: 'Hoàn tất',
  REJECTED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
};

export const SOURCE_LABEL: Record<Ticket['purchaseSource'], string> = {
  CART: 'Từ giỏ hàng',
  BUY_NOW: 'Mua ngay',
};

export const MOCK_ORDER_TEXT =
  'Đây là đơn mô phỏng. Bạn sẽ không bị trừ tiền và shop sẽ không giao hàng.';
