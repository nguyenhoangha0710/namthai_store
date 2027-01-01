# Cart · Giỏ hàng

**Cấp 2 · CART v1.0 · Đã chốt CART-Q1 đến CART-Q6** · [Quy tắc chung](../SPEC.md). Chọn đúng tính năng ở mục 3. Backend đã có CART-01 và CART-02. Giao diện web làm sau.

## 1. Trách nhiệm

Cart sở hữu giỏ của từng tài khoản khách và số lượng từng SKU trong giỏ. Giỏ không giữ hàng, không lưu giá, không lưu dấu chọn. Không gọi module nghiệp vụ khác. Trừ giỏ sau khi đặt mua làm cùng Orders (UC-04).

## 2. Căn cứ

UC-03 · FR-05, FR-06, FR-27, FR-28 · BR-002, BR-003, BR-020, BR-021. Tra [DR mục 6](../../docs/architecture/design-requirements.md), [thiết kế dữ liệu](../../docs/architecture/13-database-design.md), [ADR-002](../../docs/adr/adr-002-module-boundaries.md) và [OpenAPI](../../docs/api/15-tickets.openapi.yaml) theo operationId.

## 3. Tính năng và thứ tự làm

Đường dẫn dùng tiền tố `/api/v1`. Chỉ CUSTOMER được gọi.

| Tính năng | operationId | Kiểm chứng |
| --- | --- | --- |
| [CART-01 · Xem giỏ](CART-01-view-cart.md) | getCart · GET /cart | AT-26, AT-38 |
| [CART-02 · Thêm, sửa, xóa dòng](CART-02-edit-cart.md) | addCartItem, setCartItem, removeCartItem · /cart/items, /cart/items/{skuId} | AT-03, AT-05, AT-06, AT-37, AT-59 |

Giao diện giỏ, checkbox và tổng phần chọn (FR-29, AT-63) làm cùng web React.

## 4. Dữ liệu

| Bảng | Ràng buộc |
| --- | --- |
| carts | customer_id là khóa chính và khóa ngoại tới accounts. Tạo khi khách thêm dòng đầu tiên, mỗi khách tối đa một giỏ |
| cart_items | Khóa chính (customer_id, sku_id), qty nguyên dương, added_at. Khóa ngoại tới carts và skus, không tự xóa theo |

## 5. Quy tắc chung

- Chủ giỏ luôn lấy từ phiên đăng nhập. Không có tham số nào cho phép trỏ tới giỏ người khác.
- ADMIN gọi API giỏ nhận 403 CUSTOMER_REQUIRED.
- Thứ tự kiểm tra, mã lỗi cho ID và trường thừa theo [Catalog mục 5](../catalog/MODULE.md) và CAT-Q12. Mọi phản hồi dùng `Cache-Control: no-store`. Lỗi lưu trữ trả 503.
- `sellable`, giá, tên lấy từ Catalog và `available` lấy từ Inventory tại lúc đọc. Giỏ không chụp lại giá cũ.
- Hai thiết bị sửa cùng giỏ thì lần lượt từng lệnh. Lệnh sau tính trên số lượng mới nhất.
- Giỏ chỉ kiểm tra tồn lúc thêm hoặc sửa. Hàng có thể hết sau đó, nên đặt mua luôn kiểm tra lại.

## 6. Quyết định đã chốt

Chủ dự án duyệt ngày 2027-01-01. Mỗi dòng là chỗ tài liệu từng thiếu hoặc chưa rõ.

| Mã | Vấn đề | Quy tắc |
| --- | --- | --- |
| CART-Q1 | Giỏ có 5, sau đó chỉ còn bán được 3. Khách giảm xuống 4 thì sao? FR-06 chỉ nói không vượt số có thể bán | Từ chối 409 INSUFFICIENT_STOCK, phải giảm về 3 trở xuống. Hết sạch hàng thì chỉ xóa được dòng. Hệ thống không tự giảm số lượng |
| CART-Q2 | Thêm SKU không tồn tại hoặc còn nháp. Hợp đồng của lệnh thêm không có lỗi 404 | Trả 409 SKU_UNAVAILABLE giống hàng ngừng bán, nên khách không dò ra được hàng nháp |
| CART-Q3 | Dòng giỏ từng không có ảnh và không có ID sản phẩm, nên web không hiện được ảnh và không mở lại được trang sản phẩm | Thêm `productId` và `imageRef`. Ưu tiên ảnh riêng của SKU, không có thì ảnh chung đầu tiên, không có nữa thì null |
| CART-Q4 | Chưa nói thứ tự các dòng | Theo lúc thêm vào giỏ, dòng mới nằm cuối. Đổi số lượng không đổi chỗ. Cần thêm cột `added_at` |
| CART-Q5 | Chưa có số lượng tối đa cho một dòng | Tối đa 1.000 mỗi SKU trong giỏ. Vượt thì trả 422 ở trường số lượng, kể cả khi cộng dồn mà vượt |
| CART-Q6 | Hợp đồng ghi “hiển thị cả dòng đã ngừng bán” và “tổng cả giỏ”, chưa nói tổng có tính dòng ngừng bán không | Tính mọi dòng, đúng nghĩa tổng cả giỏ. Số tiền thật sự mua là tổng các dòng được chọn, do web tính |

Cập nhật giá và tồn qua WebSocket (FR-40, AT-66 đến AT-69) vẫn là việc riêng theo CAT-Q14.
