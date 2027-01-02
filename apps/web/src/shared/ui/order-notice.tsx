import { SHOP } from '../shop.ts';

/** Stands next to a buying button that is switched off by ORDERING_OPEN. */
export function OrderNotice() {
  return (
    <p className="notice notice-good order-notice">
      <span>
        Xin vui lòng liên hệ Nam Thái Store <a href={`tel:${SHOP.orderPhone}`}>{SHOP.orderPhone}</a>
      </span>
    </p>
  );
}
